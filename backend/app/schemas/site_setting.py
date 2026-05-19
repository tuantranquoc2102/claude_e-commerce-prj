from typing import Literal
from pydantic import BaseModel, Field


class FooterLink(BaseModel):
    label: str
    url: str


class FooterSocial(BaseModel):
    platform: Literal[
        "facebook",
        "twitter",
        "instagram",
        "linkedin",
        "youtube",
        "tiktok",
        "github",
        "email",
        "phone",
        "messenger",
        "zalo",
        "whatsapp",
    ]
    url: str
    label: str = ""


class FooterColumn(BaseModel):
    title: str = ""
    kind: Literal["text", "links", "social", "map", "mixed"] = "mixed"
    content: str = ""
    links: list[FooterLink] = Field(default_factory=list)
    social: list[FooterSocial] = Field(default_factory=list)
    map_embed: str = ""


class FooterConfig(BaseModel):
    columns_count: Literal[2, 3, 4] = 4
    columns: list[FooterColumn] = Field(default_factory=list)
    bottom_text: str = ""


HomeSectionKind = Literal[
    "hero",
    "value-props",
    "featured-slider",
    "best-sellers",
    "categories",
    "latest-products",
    "promo-banner",
    "newsletter",
    "testimonials",
    "rich-text",
    "product-catalog",
]


class HomeSection(BaseModel):
    id: str
    kind: HomeSectionKind
    enabled: bool = True
    config: dict = Field(default_factory=dict)


class HomeConfig(BaseModel):
    sections: list[HomeSection] = Field(default_factory=list)


PageSectionKind = HomeSectionKind
PageSection = HomeSection
