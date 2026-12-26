from django import forms
from django_filters import rest_framework as django_filters

from .models import Booking


class BookingFilterForm(forms.Form):
    def clean(self):
        cleaned_data = super().clean()
        date_after = cleaned_data.get("preferred_date_after")
        date_before = cleaned_data.get("preferred_date_before")
        if date_after and date_before and date_after > date_before:
            self.add_error(
                "preferred_date_after",
                "preferred_date_after must be on or before preferred_date_before.",
            )
        return cleaned_data


class BookingFilter(django_filters.FilterSet):
    preferred_date_after = django_filters.DateFilter(
        field_name="preferred_date",
        lookup_expr="gte",
    )
    preferred_date_before = django_filters.DateFilter(
        field_name="preferred_date",
        lookup_expr="lte",
    )

    class Meta:
        model = Booking
        form = BookingFilterForm
        fields = [
            "status",
            "preferred_date",
            "preferred_date_after",
            "preferred_date_before",
        ]
