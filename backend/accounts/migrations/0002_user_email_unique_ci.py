from collections import defaultdict

from django.db import migrations, models
from django.db.models.functions import Lower

import accounts.models.user


def verify_unique_non_empty_emails(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    empty_users = []
    by_email = defaultdict(list)

    for user_id, username, email in User.objects.values_list("id", "username", "email"):
        normalized = (email or "").strip().lower()
        if not normalized:
            empty_users.append(f"id={user_id} (username={username})")
        else:
            by_email[normalized].append(f"id={user_id} (username={username}, email={email})")

    duplicates = {email: users for email, users in by_email.items() if len(users) > 1}

    problems = []
    if empty_users:
        problems.append(f"Users with empty email: {', '.join(empty_users)}")
    if duplicates:
        dup_lines = [f"{email}: {', '.join(users)}" for email, users in sorted(duplicates.items())]
        problems.append("Duplicate emails (case-insensitive): " + " | ".join(dup_lines))

    if problems:
        raise RuntimeError(
            "Cannot apply unique case-insensitive email constraint without resolving existing data first. "
            + " ".join(problems)
        )


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(
            verify_unique_non_empty_emails,
            reverse_code=migrations.RunPython.noop,
        ),
        migrations.AlterModelManagers(
            name="user",
            managers=[
                ("objects", accounts.models.user.CustomUserManager()),
            ],
        ),
        migrations.AlterField(
            model_name="user",
            name="email",
            field=models.EmailField(max_length=254, verbose_name="email address"),
        ),
        migrations.AddConstraint(
            model_name="user",
            constraint=models.UniqueConstraint(
                Lower("email"),
                name="unique_user_email_ci",
            ),
        ),
    ]
