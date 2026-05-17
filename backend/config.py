from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Voi Network Mainnet
    voi_node_url: str = "https://mainnet-api.voi.nodely.dev"
    voi_node_token: str = ""
    voi_indexer_url: str = "https://mainnet-idx.voi.nodely.dev"

    # WAD ASA
    WAD_ID: int = 47138068  # Mainnet WAD ID
    wad_asa_id: int = 47138068  # Compatibility alias
    wad_decimals: int = 6
    
    # Nomadex VOI/WAD Pool (verified from voimain-analytics.nomadex.app/pools)
    # Pool ID 47166025: alphaId=0 (VOI) / betaId=47138068 (WAD) | 95.4k VOI liquidity
    POOL_ID: int = 47166025
    pool_app_id: int = 47166025  # Compatibility alias
    nomadex_analytics_url: str = "https://voimain-analytics.nomadex.app/pools"

    # Agent configuration
    peg_target: float = 1.00
    alert_threshold: float = 0.01  # 1% deviation
    agent_poll_interval: int = 30   # seconds

    # API
    backend_port: int = 8000

    # Optional signing key (mnemonic phrase)
    agent_mnemonic: Optional[str] = None

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
