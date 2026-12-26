from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("bookings", "0003_booking_reference_code_sequence"),
    ]

    operations = [
        migrations.AddIndex(
            model_name="booking",
            index=models.Index(
                fields=["status", "preferred_date"],
                name="booking_status_date_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="booking",
            index=models.Index(
                fields=["-preferred_date", "-id"],
                name="booking_pref_date_id_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="booking",
            index=models.Index(
                fields=["-created_at"],
                name="booking_created_at_idx",
            ),
        ),
    ]
