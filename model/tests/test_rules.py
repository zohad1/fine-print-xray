import json
from pathlib import Path

import pytest

from xray.rules import compiled, matches

CHECKED = [
    json.loads(line)
    for line in (Path(__file__).parents[1] / "checked-rules.jsonl").read_text("utf-8").splitlines()
]
RULES = compiled()


@pytest.mark.parametrize("name", RULES)
def test_a_changed_rule_still_finds_what_was_right(name):
    right = [row["text"] for row in CHECKED if row["rule"] == name and row["right"]]
    assert [text for text in right if not matches(RULES[name], text)] == []


@pytest.mark.parametrize(
    ("name", "text"),
    [
        ("renews-itself", "Your membership renews automatically every month until you cancel."),
        ("late-fee", "Late payments bear interest at 2% per month."),
        ("no-refund", "The joining fee is non-refundable."),
        ("price-rise", "We may increase your monthly fee at any time."),
        ("exit-fee", "If you cancel early you must pay an early termination fee of $200."),
        ("deposit-kept", "The landlord may keep the deposit for any reason."),
        ("no-class-action", "You waive the right to take part in a class action."),
        ("you-cover-costs", "The Tenant shall indemnify the Landlord against all claims."),
        ("data-shared", "We may share your personal information with our advertising partners."),
        ("content-licence", "You grant us a perpetual, irrevocable licence to your photos."),
        ("no-competing", "The Employee shall not work for any competitor for two years."),
        ("work-is-theirs", "Anything you create during employment is the property of the Company."),
        ("no-criticism", "You must not post any negative review of the Company."),
        ("rights-waived", "The Tenant waives all rights to notice under local law."),
        ("entry-at-will", "The Landlord may enter the property at any time without notice."),
        ("repairs-on-you", "The Tenant is responsible for the cost of all repairs."),
        ("pay-back-training", "You must repay the training costs if you leave within two years."),
        ("unpaid-hours", "You may be asked to work extra hours without additional pay."),
    ],
)
def test_finds_a_typical_clause(name, text):
    assert matches(RULES[name], text)


@pytest.mark.parametrize(
    "text",
    [
        "You may cancel at any time and pay nothing more.",
        "We will never sell your personal information to third parties.",
        "The Landlord must give 24 hours notice before entering.",
        "Fees are refunded in full if we cancel a class.",
        "We will not increase your rent during the first year.",
        "The Company pays for training and asks for nothing back.",
        "A statement made under penalty of perjury.",
    ],
)
def test_leaves_fair_clauses_alone(text):
    assert [name for name, rule in RULES.items() if matches(rule, text)] == []
