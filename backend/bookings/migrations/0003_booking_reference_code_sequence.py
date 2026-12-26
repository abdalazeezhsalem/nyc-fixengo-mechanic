from django.db import migrations

BOOKING_REFERENCE_SEQUENCE = "booking_reference_code_seq"


def create_and_seed_booking_reference_sequence(apps, schema_editor):
    if schema_editor.connection.vendor != "postgresql":
        return

    Booking = apps.get_model("bookings", "Booking")
    table_name = schema_editor.connection.ops.quote_name(Booking._meta.db_table)

    with schema_editor.connection.cursor() as cursor:
        cursor.execute(
            f"""
            CREATE SEQUENCE IF NOT EXISTS {BOOKING_REFERENCE_SEQUENCE}
            START WITH 1001
            INCREMENT BY 1
            NO CYCLE
            """
        )
        # Seed past the highest existing NYC-<digits> code without modifying any rows.
        # Empty DB (or codes <= 1000) sets current value to 1000 with is_called=true
        # so the first nextval() returns 1001 (NYC-1001).
        cursor.execute(
            f"""
            SELECT setval(
                %s,
                GREATEST(
                    1000,
                    COALESCE(
                        (
                            SELECT MAX(
                                CAST(substring(reference_code FROM '^NYC-([0-9]{{1,16}})$') AS BIGINT)
                            )
                            FROM {table_name}
                            WHERE reference_code ~ '^NYC-[0-9]{{1,16}}$'
                        ),
                        1000
                    )
                ),
                true
            )
            """,
            [BOOKING_REFERENCE_SEQUENCE],
        )


def drop_booking_reference_sequence(apps, schema_editor):
    if schema_editor.connection.vendor != "postgresql":
        return

    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"DROP SEQUENCE IF EXISTS {BOOKING_REFERENCE_SEQUENCE}")


class Migration(migrations.Migration):

    dependencies = [
        ("bookings", "0002_booking_reference_code_and_admin_notes"),
    ]

    operations = [
        migrations.RunPython(
            create_and_seed_booking_reference_sequence,
            reverse_code=drop_booking_reference_sequence,
        ),
    ]
