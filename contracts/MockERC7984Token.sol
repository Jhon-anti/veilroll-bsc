// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import { FHE, ebool, euint64, externalEuint64 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaMultiChainConfig } from "@fhevm/solidity/config/ZamaConfig.sol";
import { IERC7984 } from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import { IERC7984Receiver } from "@openzeppelin/confidential-contracts/interfaces/IERC7984Receiver.sol";
import { ERC165 } from "@openzeppelin/contracts/utils/introspection/ERC165.sol";
import { IERC165 } from "@openzeppelin/contracts/interfaces/IERC165.sol";

/**
 * @title MockERC7984Token
 * @notice Minimal ERC-7984 confidential token for Hardhat FHEVM tests and
 *         BSC testnet simulation. Mirrors ERC-7984's zero-move invariant on
 *         insufficient balance instead of reverting.
 */
contract MockERC7984Token is ZamaMultiChainConfig, ERC165, IERC7984 {
    string private _name;
    string private _symbol;
    uint8 private immutable _decimals;
    address public immutable admin;

    euint64 private _totalSupply;
    mapping(address => euint64) private _balances;
    mapping(address => mapping(address => uint48)) private _operators;

    error UnauthorizedCaller();
    error InvalidReceiver();
    error HandleNotAllowed();

    constructor(string memory name_, string memory symbol_, uint8 decimals_) {
        _name = name_;
        _symbol = symbol_;
        _decimals = decimals_;
        admin = msg.sender;
    }

    function supportsInterface(
        bytes4 interfaceId
    ) public view virtual override(ERC165, IERC165) returns (bool) {
        return interfaceId == type(IERC7984).interfaceId || super.supportsInterface(interfaceId);
    }

    function name() external view override returns (string memory) {
        return _name;
    }

    function symbol() external view override returns (string memory) {
        return _symbol;
    }

    function decimals() external view override returns (uint8) {
        return _decimals;
    }

    function contractURI() external pure override returns (string memory) {
        return "";
    }

    function confidentialTotalSupply() external view override returns (euint64) {
        return _totalSupply;
    }

    function confidentialBalanceOf(address account) external view override returns (euint64) {
        return _balances[account];
    }

    function isOperator(address holder, address spender) public view override returns (bool) {
        return holder == spender || _operators[holder][spender] >= block.timestamp;
    }

    function setOperator(address operator, uint48 until) external override {
        _operators[msg.sender][operator] = until;
        emit OperatorSet(msg.sender, operator, until);
    }

    function mint(address to, uint64 clearAmount) external {
        if (msg.sender != admin) {
            revert UnauthorizedCaller();
        }
        euint64 amt = FHE.asEuint64(clearAmount);
        euint64 currentBal = _balances[to];
        euint64 newBal = FHE.isInitialized(currentBal) ? FHE.add(currentBal, amt) : amt;
        _balances[to] = newBal;
        FHE.allowThis(newBal);
        FHE.allow(newBal, to);

        euint64 newSupply = FHE.isInitialized(_totalSupply) ? FHE.add(_totalSupply, amt) : amt;
        _totalSupply = newSupply;
        FHE.allowThis(newSupply);

        emit ConfidentialTransfer(address(0), to, amt);
    }

    function confidentialTransfer(
        address to,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof
    ) external override returns (euint64) {
        euint64 amt = FHE.fromExternal(encryptedAmount, inputProof);
        return _transfer(msg.sender, to, amt);
    }

    function confidentialTransfer(
        address to,
        euint64 amount
    ) external override returns (euint64 transferred) {
        if (!FHE.isSenderAllowed(amount)) {
            revert HandleNotAllowed();
        }
        return _transfer(msg.sender, to, amount);
    }

    function confidentialTransferFrom(
        address from,
        address to,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof
    ) external override returns (euint64) {
        if (!isOperator(from, msg.sender)) {
            revert UnauthorizedCaller();
        }
        euint64 amt = FHE.fromExternal(encryptedAmount, inputProof);
        return _transfer(from, to, amt);
    }

    function confidentialTransferFrom(
        address from,
        address to,
        euint64 amount
    ) external override returns (euint64 transferred) {
        if (!isOperator(from, msg.sender)) {
            revert UnauthorizedCaller();
        }
        if (!FHE.isSenderAllowed(amount)) {
            revert HandleNotAllowed();
        }
        return _transfer(from, to, amount);
    }

    function confidentialTransferAndCall(
        address to,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof,
        bytes calldata data
    ) external override returns (euint64 transferred) {
        euint64 amt = FHE.fromExternal(encryptedAmount, inputProof);
        return _transferAndCall(msg.sender, to, amt, data);
    }

    function confidentialTransferAndCall(
        address to,
        euint64 amount,
        bytes calldata data
    ) external override returns (euint64 transferred) {
        if (!FHE.isSenderAllowed(amount)) {
            revert HandleNotAllowed();
        }
        return _transferAndCall(msg.sender, to, amount, data);
    }

    function confidentialTransferFromAndCall(
        address from,
        address to,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof,
        bytes calldata data
    ) external override returns (euint64 transferred) {
        if (!isOperator(from, msg.sender)) {
            revert UnauthorizedCaller();
        }
        euint64 amt = FHE.fromExternal(encryptedAmount, inputProof);
        return _transferAndCall(from, to, amt, data);
    }

    function confidentialTransferFromAndCall(
        address from,
        address to,
        euint64 amount,
        bytes calldata data
    ) external override returns (euint64 transferred) {
        if (!isOperator(from, msg.sender)) {
            revert UnauthorizedCaller();
        }
        if (!FHE.isSenderAllowed(amount)) {
            revert HandleNotAllowed();
        }
        return _transferAndCall(from, to, amount, data);
    }

    function _transfer(address from, address to, euint64 amount) internal returns (euint64) {
        if (to == address(0)) {
            revert InvalidReceiver();
        }
        euint64 fromBal = FHE.isInitialized(_balances[from])
            ? _balances[from]
            : FHE.asEuint64(0);
        euint64 toBal = FHE.isInitialized(_balances[to])
            ? _balances[to]
            : FHE.asEuint64(0);

        // ERC-7984 invariant: move encrypted 0 on insufficient balance instead of reverting
        ebool hasEnough = FHE.le(amount, fromBal);
        euint64 transferred = FHE.select(hasEnough, amount, FHE.asEuint64(0));

        euint64 newFrom = FHE.sub(fromBal, transferred);
        euint64 newTo = FHE.add(toBal, transferred);

        _balances[from] = newFrom;
        _balances[to] = newTo;

        FHE.allowThis(newFrom);
        FHE.allow(newFrom, from);
        FHE.allowThis(newTo);
        FHE.allow(newTo, to);

        FHE.allowThis(transferred);
        FHE.allow(transferred, from);
        FHE.allow(transferred, to);
        FHE.allowTransient(transferred, msg.sender);

        emit ConfidentialTransfer(from, to, transferred);
        return transferred;
    }

    function _transferAndCall(
        address from,
        address to,
        euint64 amount,
        bytes calldata data
    ) internal returns (euint64) {
        euint64 transferred = _transfer(from, to, amount);
        if (to.code.length > 0) {
            FHE.allowTransient(transferred, to);
            ebool accepted = IERC7984Receiver(to).onConfidentialTransferReceived(
                msg.sender,
                from,
                transferred,
                data
            );
            euint64 refund = FHE.select(accepted, FHE.asEuint64(0), transferred);
            _transfer(to, from, refund);
            return FHE.select(accepted, transferred, FHE.asEuint64(0));
        }
        return transferred;
    }
}
