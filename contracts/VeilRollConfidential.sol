// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import { FHE, ebool, euint32, euint64, externalEuint64 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaMultiChainConfig } from "@fhevm/solidity/config/ZamaConfig.sol";
import { IERC7984 } from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title VeilRollConfidential
 * @notice Confidential FHE payroll with homomorphic bonus caps and sealed-bid
 *         contractor RFPs on BNB Chain using Zama FHEVM + ERC-7984 tokens.
 * @dev    Inherits ZamaMultiChainConfig so coprocessor addresses resolve
 *         automatically from block.chainid (BSC Testnet 97, BSC Mainnet 56,
 *         or local Hardhat 31337).
 */
contract VeilRollConfidential is ZamaMultiChainConfig, ReentrancyGuard {
    struct Paycheck {
        address employer;
        address employee;
        IERC7984 token;
        uint48 unlockTime;
        uint64 publicBonusCap;
        bool claimed;
        euint64 escrowedAmount;
    }

    struct RFP {
        address client;
        string titleHash;
        uint48 deadline;
        uint32 bidCount;
        bool finalized;
        euint64 lowestBid;
        euint32 winningBidIndex;
    }

    uint256 public paycheckCount;
    uint256 public rfpCount;

    mapping(uint256 => Paycheck) private _paychecks;
    mapping(uint256 => RFP) private _rfps;
    mapping(uint256 => mapping(uint32 => address)) private _rfpBidders;
    mapping(uint256 => mapping(uint32 => euint64)) private _rfpBids;

    event PaycheckCreated(
        uint256 indexed paycheckId,
        address indexed employer,
        address indexed employee,
        address token,
        uint48 unlockTime,
        uint64 publicBonusCap
    );
    event PaycheckClaimed(uint256 indexed paycheckId, address indexed employee);

    event RFPCreated(
        uint256 indexed rfpId,
        address indexed client,
        string titleHash,
        uint48 deadline
    );
    event SealedBidSubmitted(uint256 indexed rfpId, uint32 indexed bidIndex, address indexed bidder);
    event RFPFinalized(uint256 indexed rfpId, uint32 bidCount);

    error InvalidAddress();
    error InvalidDeadline();
    error NotEmployee();
    error AlreadyClaimed();
    error PaycheckLocked();
    error RFPNotFound();
    error RFPClosed();
    error RFPStillOpen();
    error RFPAlreadyFinalized();
    error NoBidsSubmitted();

    /**
     * @notice Escrows a confidential paycheck with a homomorphic bonus cap.
     *         The employer must first grant operator approval to this contract
     *         on the ERC-7984 token via `setOperator(address(this), until)`.
     */
    function createConfidentialPaycheck(
        address employee,
        IERC7984 token,
        uint48 unlockTime,
        externalEuint64 encBaseSalary,
        bytes calldata salaryProof,
        externalEuint64 encBonus,
        bytes calldata bonusProof,
        uint64 publicBonusCap
    ) external nonReentrant returns (uint256 paycheckId) {
        if (employee == address(0) || address(token) == address(0)) {
            revert InvalidAddress();
        }

        // Import encrypted inputs verified for this contract and caller
        euint64 baseSalary = FHE.fromExternal(encBaseSalary, salaryProof);
        euint64 bonus = FHE.fromExternal(encBonus, bonusProof);

        // Homomorphic bonus clamp: min(bonus, publicBonusCap) without revealing bonus
        euint64 capHandle = FHE.asEuint64(publicBonusCap);
        euint64 cappedBonus = FHE.select(FHE.le(bonus, capHandle), bonus, capHandle);

        // Overflow-safe encrypted addition
        euint64 sum = FHE.add(baseSalary, cappedBonus);
        euint64 requested = FHE.select(FHE.ge(sum, baseSalary), sum, baseSalary);

        // Pull strictly from msg.sender using ERC-7984 operator model
        FHE.allowTransient(requested, address(token));
        euint64 actuallyMoved = token.confidentialTransferFrom(msg.sender, address(this), requested);

        // Store ONLY the actual transferred amount (ERC-7984 moves encrypted 0 on shortfall)
        FHE.allowThis(actuallyMoved);
        FHE.allow(actuallyMoved, employee);
        FHE.allow(actuallyMoved, msg.sender);

        paycheckId = paycheckCount++;
        _paychecks[paycheckId] = Paycheck({
            employer: msg.sender,
            employee: employee,
            token: token,
            unlockTime: unlockTime,
            publicBonusCap: publicBonusCap,
            claimed: false,
            escrowedAmount: actuallyMoved
        });

        emit PaycheckCreated(
            paycheckId,
            msg.sender,
            employee,
            address(token),
            unlockTime,
            publicBonusCap
        );
    }

    /**
     * @notice Claims a time-locked confidential paycheck into the employee's wallet.
     */
    function claimPaycheck(uint256 paycheckId) external nonReentrant {
        Paycheck storage p = _paychecks[paycheckId];
        if (msg.sender != p.employee) {
            revert NotEmployee();
        }
        if (p.claimed) {
            revert AlreadyClaimed();
        }
        if (block.timestamp < p.unlockTime) {
            revert PaycheckLocked();
        }

        // Checks-effects-interactions before external token call
        p.claimed = true;

        FHE.allowTransient(p.escrowedAmount, address(p.token));
        euint64 transferred = p.token.confidentialTransfer(p.employee, p.escrowedAmount);
        FHE.allowThis(transferred);
        FHE.allow(transferred, p.employee);

        emit PaycheckClaimed(paycheckId, p.employee);
    }

    /**
     * @notice Returns paycheck metadata and the encrypted escrowed amount handle.
     */
    function getPaycheck(
        uint256 paycheckId
    )
        external
        view
        returns (
            address employer,
            address employee,
            address token,
            uint48 unlockTime,
            uint64 publicBonusCap,
            bool claimed,
            euint64 escrowedAmount
        )
    {
        Paycheck storage p = _paychecks[paycheckId];
        return (
            p.employer,
            p.employee,
            address(p.token),
            p.unlockTime,
            p.publicBonusCap,
            p.claimed,
            p.escrowedAmount
        );
    }

    /**
     * @notice Opens a sealed-bid contractor RFP where only the lowest bid is revealed
     *         at finalization while losing bids remain permanently confidential.
     */
    function createRFP(
        string calldata titleHash,
        uint48 deadline
    ) external returns (uint256 rfpId) {
        if (deadline <= block.timestamp) {
            revert InvalidDeadline();
        }

        rfpId = rfpCount++;
        RFP storage rfp = _rfps[rfpId];
        rfp.client = msg.sender;
        rfp.titleHash = titleHash;
        rfp.deadline = deadline;

        emit RFPCreated(rfpId, msg.sender, titleHash, deadline);
    }

    /**
     * @notice Submits an encrypted contractor bid and homomorphically updates the
     *         running lowest bid without exposing any bidder's quote.
     */
    function submitSealedBid(
        uint256 rfpId,
        externalEuint64 encBid,
        bytes calldata bidProof
    ) external returns (uint32 bidIndex) {
        if (rfpId >= rfpCount) {
            revert RFPNotFound();
        }
        RFP storage rfp = _rfps[rfpId];
        if (block.timestamp >= rfp.deadline || rfp.finalized) {
            revert RFPClosed();
        }

        euint64 bid = FHE.fromExternal(encBid, bidProof);
        bidIndex = rfp.bidCount++;

        _rfpBidders[rfpId][bidIndex] = msg.sender;
        _rfpBids[rfpId][bidIndex] = bid;
        FHE.allowThis(bid);
        FHE.allow(bid, msg.sender);

        if (bidIndex == 0) {
            rfp.lowestBid = bid;
            rfp.winningBidIndex = FHE.asEuint32(0);
        } else {
            ebool isLower = FHE.lt(bid, rfp.lowestBid);
            rfp.lowestBid = FHE.select(isLower, bid, rfp.lowestBid);
            rfp.winningBidIndex = FHE.select(
                isLower,
                FHE.asEuint32(bidIndex),
                rfp.winningBidIndex
            );
        }

        FHE.allowThis(rfp.lowestBid);
        FHE.allow(rfp.lowestBid, rfp.client);
        FHE.allowThis(rfp.winningBidIndex);
        FHE.allow(rfp.winningBidIndex, rfp.client);

        emit SealedBidSubmitted(rfpId, bidIndex, msg.sender);
    }

    /**
     * @notice After deadline, marks ONLY the winning lowest bid and winning index
     *         publicly decryptable while keeping all losing bids encrypted forever.
     */
    function finalizeRFP(uint256 rfpId) external {
        if (rfpId >= rfpCount) {
            revert RFPNotFound();
        }
        RFP storage rfp = _rfps[rfpId];
        if (block.timestamp < rfp.deadline) {
            revert RFPStillOpen();
        }
        if (rfp.finalized) {
            revert RFPAlreadyFinalized();
        }
        if (rfp.bidCount == 0) {
            revert NoBidsSubmitted();
        }

        rfp.finalized = true;
        FHE.makePubliclyDecryptable(rfp.lowestBid);
        FHE.makePubliclyDecryptable(rfp.winningBidIndex);

        emit RFPFinalized(rfpId, rfp.bidCount);
    }

    function getRFP(
        uint256 rfpId
    )
        external
        view
        returns (
            address client,
            string memory titleHash,
            uint48 deadline,
            uint32 bidCount,
            bool finalized,
            euint64 lowestBid,
            euint32 winningBidIndex
        )
    {
        RFP storage rfp = _rfps[rfpId];
        return (
            rfp.client,
            rfp.titleHash,
            rfp.deadline,
            rfp.bidCount,
            rfp.finalized,
            rfp.lowestBid,
            rfp.winningBidIndex
        );
    }

    function getRFPBidder(uint256 rfpId, uint32 bidIndex) external view returns (address bidder) {
        return _rfpBidders[rfpId][bidIndex];
    }

    function getRFPBidHandle(uint256 rfpId, uint32 bidIndex) external view returns (euint64 bid) {
        return _rfpBids[rfpId][bidIndex];
    }
}
