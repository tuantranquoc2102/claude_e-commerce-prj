from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    PROJECT_NAME: str = "Ocean Store API"
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str = "postgresql+psycopg://ecommerce:ecommerce@postgres:5432/ecommerce"

    SECRET_KEY: str = "change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    PAYPAL_CLIENT_ID: str = ""
    PAYPAL_CLIENT_SECRET: str = ""
    PAYPAL_MODE: str = "sandbox"

    MOMO_PARTNER_CODE: str = ""
    MOMO_ACCESS_KEY: str = ""
    MOMO_SECRET_KEY: str = ""
    MOMO_MODE: str = "sandbox"
    USD_TO_VND_RATE: float = 25000.0

    BANK_BIN: str = "970422"
    BANK_ACCOUNT_NUMBER: str = "0123456789"
    BANK_ACCOUNT_NAME: str = "OCEAN STORE"
    BANK_NAME: str = "MB Bank"

    SMTP_HOST: str = "mailhog"
    SMTP_PORT: int = 1025
    FROM_EMAIL: str = "noreply@oceanstore.com"

    FRONTEND_URL: str = "http://localhost:5173"

    ADMIN_EMAIL: str = "admin@oceanstore.com"
    ADMIN_PASSWORD: str = "Admin@12345"

    DIGITAL_FILES_DIR: str = "/app/digital_files"

    DEBUG_OTP: bool = True
    OTP_TTL_MINUTES: int = 10
    EMAIL_TOKEN_TTL_HOURS: int = 24

    @property
    def paypal_api_base(self) -> str:
        if self.PAYPAL_MODE == "live":
            return "https://api-m.paypal.com"
        return "https://api-m.sandbox.paypal.com"

    @property
    def momo_api_base(self) -> str:
        if self.MOMO_MODE == "live":
            return "https://payment.momo.vn"
        return "https://test-payment.momo.vn"

    @property
    def momo_configured(self) -> bool:
        return bool(self.MOMO_PARTNER_CODE and self.MOMO_ACCESS_KEY and self.MOMO_SECRET_KEY)


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
