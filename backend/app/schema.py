from collections import Counter
from typing import Annotated, Literal, get_args
from pydantic import BaseModel, Field, ConfigDict, model_validator
import re

Kind = Literal["rect", "ellipse", "line", "arrow", "text"]
Language = Literal[
    "Hindi", "English", "Spanish", "French", "German", "Arabic", "Bengali",
    "Gujarati", "Kannada", "Malayalam", "Marathi", "Punjabi", "Tamil", "Telugu",
    "Urdu", "Assamese", "Odia", "Nepali", "Chinese", "Japanese", "Korean",
    "Portuguese", "Russian", "Italian", "Indonesian", "Turkish",
]
LANGUAGES = get_args(Language)

class Element(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False, strict=True)
    id: str = Field(min_length=1, max_length=48, pattern=r"^[a-zA-Z0-9_-]+$")
    kind: Kind
    x: float = Field(ge=0, le=3000)
    y: float = Field(ge=0, le=3000)
    # rect/ellipse: width/height; line/arrow: endpoint; text: unused (set 0)
    a: float = Field(ge=0, le=3000)
    b: float = Field(ge=0, le=3000)
    stroke: str = Field(pattern=r"^(none|#[0-9a-fA-F]{6})$")
    fill: str = Field(pattern=r"^(none|#[0-9a-fA-F]{6})$")
    stroke_width: float = Field(ge=0, le=20)
    font_size: float = Field(ge=8, le=100)
    source: str = Field(max_length=400)
    text: str = Field(max_length=400)
    protected: bool
    @model_validator(mode="after")
    def check_kind(self):
        if self.kind == "text":
            if re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]", self.source + self.text):
                raise ValueError("Label contains invalid XML characters")
            if not self.source.strip() or not self.text.strip():
                raise ValueError("empty label")
            if self.protected and self.source != self.text:
                raise ValueError("protected label changed")
        elif self.source or self.text:
            raise ValueError("non-text element contains text")
        if self.kind in ("rect", "ellipse") and (self.a <= 0 or self.b <= 0):
            raise ValueError("shape dimensions must be positive")
        return self

class Scene(BaseModel):
    model_config = ConfigDict(extra="forbid")
    elements: list[Element] = Field(min_length=1, max_length=250)
    notes: list[Annotated[str, Field(max_length=1000)]] = Field(max_length=20)
    @model_validator(mode="after")
    def ids(self):
        if len({e.id for e in self.elements}) != len(self.elements):
            raise ValueError("duplicate element id")
        return self

def provider_schema():
    # Deliberately uses simple supported JSON Schema forms rather than a recursive union.
    return {
        "type": "object",
        "properties": {
            "elements": {"type": "array", "items": {
                "type": "object", "properties": {
                    "id": {"type": "string"}, "kind": {"type": "string", "enum": ["rect","ellipse","line","arrow","text"]},
                    **{k: {"type": "number", "minimum": 0, "maximum": 3000} for k in ("x","y","a","b")},
                    "stroke_width": {"type": "number", "minimum": 0, "maximum": 20},
                    "font_size": {"type": "number", "minimum": 8, "maximum": 100},
                    **{k: {"type": "string"} for k in ("stroke","fill","source","text")},
                    "protected": {"type": "boolean"}
                }, "required": list(Element.model_fields)}},
            "notes": {"type": "array", "items": {"type": "string"}}
        }, "required": ["elements","notes"]
    }

# Preserve common scientific spans even when prose surrounds them. Ambiguous
# single words are left to the translator. This is not a general math parser.
_number = r"[+−-]?(?:\d+(?:[.,]\d+)?|\.\d+)(?:[eE][+−-]?\d+)?"
_power = r"(?:[²³⁰¹⁴⁵⁶⁷⁸⁹⁻]+|\^[+−-]?\d+)?"
_unit = r"(?:°[CF]|[kMGTcmnμµu]?(?:mol|Hz|Pa|Ohm|W|V|A|N|J|g|m|s|L|l|K|F|Ω)|min|atm|bar|h|%)" + _power
_units = _unit + rf"(?:[·/]{_unit})*"
# Restrict multi-letter compounds to element symbols so all-caps headings such
# as RAW WATER do not get treated as protected formulas.
_symbols = (
    "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn "
    "Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La "
    "Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po "
    "At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg "
    "Cn Nh Fl Mc Lv Ts Og"
)
_atom = "(?:" + "|".join(_symbols.split()) + ")"
_chemical = rf"(?:\d+)?(?:(?:{_atom}[₀-₉0-9]*){{2,}}|{_atom}[₀-₉0-9]+)(?:[⁺⁻]+)?"
_var = r"[A-Za-zα-ωΑ-Ω][A-Za-zα-ωΑ-Ω0-9₀-₉²³]{0,2}"
_operand = rf"(?:{_var}|{_number})"
_equation = rf"{_var}\s*(?:=|≈|≤|≥)\s*{_operand}(?:\s*[+−*/×÷^-]\s*{_operand}|\s+[a-zA-Z](?![a-zA-Z]))*"
NOTATION = re.compile(
    rf"(?<![A-Za-z0-9])(?:{_equation}|{_chemical}|[α-ωΑ-Ω][A-Za-z]?|"
    rf"{_number}\s*{_units}|{_units})(?![A-Za-z0-9])"
    rf"|{_number}|[±∞∑∫√≈≠≥≤°%→←⇌]"
)


def notation_preserved(source: str, text: str) -> bool:
    return all(text.count(token) >= count for token, count in
               Counter(NOTATION.findall(source)).items())


def is_formula(s: str) -> bool:
    t = s.strip()
    residual = NOTATION.sub("", t)
    if t and re.fullmatch(r"[\s.,+−\-*/×÷=<>^()\[\]]*", residual):
        return True
    return bool("=" in t and not re.search("[A-Za-z]{4,}", t) and
                re.fullmatch(r"[A-Za-z0-9α-ωΑ-Ω\s.+−\-*/×÷^()₀-₉²³=]+", t))
