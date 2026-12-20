import re

from django.db import migrations, models


def backfill_reference_codes(apps, schema_editor):
    Booking = apps.get_model("bookings", "Booking")
    used_codes = set()
    max_number = 1000

    for code in Booking.objects.exclude(reference_code__isnull=True).exclude(
        reference_code=""
    ).values_list("reference_code", flat=True):
        used_codes.add(code)
        match = re.fullmatch(r"NYC-(\d+)", code)
        if match:
            max_number = max(max_number, int(match.group(1)))

    for booking in Booking.objects.order_by("id"):
        if booking.reference_code:
            continue
        max_number += 1
        candidate = f"NYC-{max_number}"
        while candidate in used_codes:
            max_number += 1
            candidate = f"NYC-{max_number}"
        booking.reference_code = candidate
        used_codes.add(candidate)
        booking.save(update_fields=["reference_code"])


class Migration(migrations.Migration):

    dependencies = [
        ("bookings", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="booking",
            name="admin_notes",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="booking",
            name="reference_code",
            field=models.CharField(
                blank=True,
                editable=False,
                max_length=20,
                null=True,
            ),
        ),
        migrations.RunPython(
            backfill_reference_codes,
            reverse_code=migrations.RunPython.noop,
        ),
        migrations.AlterField(
            model_name="booking",
            name="reference_code",
            field=models.CharField(
                editable=False,
                max_length=20,
                unique=True,
            ),
        ),
    ]
