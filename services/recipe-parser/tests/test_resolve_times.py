import pytest

from app.parsing import resolve_times, parse_yields


class FakeScraper:
    def __init__(self, prep=None, cook=None, total=None):
        self._prep = prep
        self._cook = cook
        self._total = total

    def prep_time(self):
        return self._prep

    def cook_time(self):
        return self._cook

    def total_time(self):
        return self._total


class TestResolveTimes:
    def test_both_prep_and_cook_present(self):
        assert resolve_times(FakeScraper(prep=10, cook=30)) == (10, 30)

    def test_prep_and_total_derives_cook(self):
        assert resolve_times(FakeScraper(prep=10, total=40)) == (10, 30)

    def test_prep_and_total_where_total_less_than_prep(self):
        assert resolve_times(FakeScraper(prep=30, total=20)) == (30, None)

    def test_total_only_returns_as_cook(self):
        assert resolve_times(FakeScraper(total=45)) == (None, 45)

    def test_nothing_returns_none_none(self):
        assert resolve_times(FakeScraper()) == (None, None)

    def test_prep_only(self):
        assert resolve_times(FakeScraper(prep=15)) == (15, None)

    def test_cook_only(self):
        assert resolve_times(FakeScraper(cook=25)) == (None, 25)

    def test_all_three_uses_prep_and_cook(self):
        assert resolve_times(FakeScraper(prep=5, cook=20, total=25)) == (5, 20)


class TestParseYields:
    def test_extracts_number_from_servings_string(self):
        assert parse_yields("4 servings") == 4

    def test_extracts_number_from_serves_prefix(self):
        assert parse_yields("Serves 6") == 6

    def test_returns_none_for_none_input(self):
        assert parse_yields(None) is None

    def test_returns_none_for_empty_string(self):
        assert parse_yields("") is None

    def test_returns_none_for_no_digits(self):
        assert parse_yields("several portions") is None

    def test_extracts_first_number(self):
        assert parse_yields("6-8 servings") == 6
