"""
We found the actual 4-byte selectors from the bytecblock:
[2]  = 0x151f7c75
[14] = 0x82e573c4
[15] = 0xda7025b9
[20] = 0x7983c35c
[21] = 0x84ec13d5
[22] = 0x1b8ca919
[24] = 0x7048d0ea

These are ARC-4 SHA512/256 selectors. Let's reverse-engineer them by
computing SHA512/256 of known method signatures and comparing.

Also: from the error message, the match happens against ApplicationArgs[0].
The match at pos 4137 has selector 0x1969f865 pushed just before it (from pushbytes).
But the bytecblock has the selectors listed above.

Let's try two approaches:
1. Brute-force known signature names against all selectors
2. Send requests using each selector directly and see which one doesn't give "err"
"""
import hashlib
import struct

# The selectors we found
found_selectors = {
    "151f7c75",
    "82e573c4", 
    "da7025b9",
    "7983c35c",
    "84ec13d5",
    "1b8ca919",
    "7048d0ea",
    "1969f865",  # the one near match at 4137
}

# Generate a large number of possible ARC-4 method signatures
# Focus on common DEX/pool methods
base_names = [
    "swap", "trade", "exchange", "buy", "sell", "mint", "burn",
    "deposit", "withdraw", "redeem", "flash",
    "addLiquidity", "removeLiquidity", "provideLiquidity",
    "pool", "poolSwap", "poolDeposit",
    "initialize", "init", "setup", "create",
    "getReserves", "getPrice", "getAmountOut", "getAmountIn",
    "quote", "getQuote",
    "claimFees", "collectFees",
    "transfer", "transferFrom", "approve",
    "arc200_transfer", "arc200_transferFrom", "arc200_approve",
    "noop", "optIn", "optOut",
    "swapExactIn", "swapExactOut",
    "nativeSwap", "tokenSwap",
    "swapA", "swapB",
    "trampoline",
    "alpha_swap", "beta_swap",
]

arg_combos = [
    "()",
    "(uint64)",
    "(uint64,uint64)",
    "(uint64,uint64,uint64)",
    "(uint64,uint64,address)",
    "(uint64,uint64,uint64,address)",
    "(uint64,uint64,uint64,uint64)",
    "(address,uint64)",
    "(address,uint64,uint64)",
    "(byte[],uint64,uint64)",
    "(uint256)",
    "(uint256,uint256)",
    "(uint256,address)",
    "(uint256,uint256,address)",
]

return_types = ["void", "uint64", "uint256", "bool", "(uint64,uint64)", ""]

print("=== Brute-forcing selectors ===")
found_matches = {}

for name in base_names:
    for args in arg_combos:
        for ret in return_types:
            if ret:
                sig = f"{name}{args}{ret}"
            else:
                sig = f"{name}{args}"
            
            h = hashlib.new("sha512_256")
            h.update(sig.encode())
            sel = h.digest()[:4].hex()
            
            if sel in found_selectors:
                found_matches[sel] = sig
                print(f"  MATCH: 0x{sel} = {sig}")

print(f"\nFound {len(found_matches)} matches out of {len(found_selectors)} selectors")
print("\nUnmatched selectors:")
for sel in found_selectors:
    if sel not in found_matches:
        print(f"  0x{sel}")

print("\n=== Try sending each selector directly to identify swap ===")
print("Selectors to try as first argument (use these in executioner.py):")
for sel, sig in found_matches.items():
    print(f"  bytes.fromhex('{sel}') -> {sig}")
for sel in found_selectors:
    if sel not in found_matches:
        print(f"  bytes.fromhex('{sel}') -> (unknown method)")
