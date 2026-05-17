from algosdk import mnemonic, account

m = "faith parrot legal fever cancel repeat space sing day nasty unable dignity cancel session lounge absorb casino wrestle dirt couch grain sign walnut abandon media"
pk = mnemonic.to_private_key(m)
addr = account.address_from_private_key(pk)
print(f"Mnemonic Address: {addr}")
