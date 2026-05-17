from algosdk.logic import get_application_address
try:
    print(f"App Address for 47138001: {get_application_address(47138001)}")
except Exception as e:
    print(f"Error: {e}")
