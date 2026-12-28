from xray.text import letters, normalise, words


def test_punctuation_and_case_do_not_matter():
    assert normalise('You MAY-NOT cancel ( "Tinder" ) .') == "you may not cancel tinder"


def test_words_run_up_to_three_and_skip_single_letters():
    found = words(normalise("At a time we choose"))
    assert set(found) == {
        "at", "time", "we", "choose",
        "at time", "time we", "we choose",
        "at time we", "time we choose",
    }  # fmt: skip


def test_letters_stay_inside_one_word():
    assert set(letters("no fee")) == {
        " no",
        "no ",
        " no ",
        " fe",
        "fee",
        "ee ",
        " fee",
        "fee ",
        " fee ",
    }


def test_letters_count_repeats():
    assert letters("banana").count("ana") == 2
