"""
Django management command to create the Administrator user and default groups.
"""
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User, Group
from accounts.models import UserProfile


class Command(BaseCommand):
    help = 'Creates the Administrator user with full privileges and default groups'

    def handle(self, *args, **options):
        username = 'Administrator'
        password = 'Administrator12345'
        email = 'admin@hararland.gov.et'

        # Define all required groups
        all_groups = ['Administrators', 'Editors', 'Viewers', 'File Tracker', 'Standard Users']
        
        # Create all groups if they don't exist
        for group_name in all_groups:
            group, created = Group.objects.get_or_create(name=group_name)
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created group: "{group_name}"'))
            else:
                self.stdout.write(self.style.WARNING(f'Group "{group_name}" already exists'))

        # Get the Administrators group
        admin_group = Group.objects.get(name='Administrators')

        # Check if user already exists
        if User.objects.filter(username=username).exists():
            user = User.objects.get(username=username)
            self.stdout.write(self.style.WARNING(f'User "{username}" already exists.'))
            
            # Update password and ensure admin privileges
            user.set_password(password)
            user.is_staff = True
            user.is_superuser = True
            user.save()
            self.stdout.write(self.style.SUCCESS(f'Updated password and admin privileges for "{username}".'))
            
            # Add to Administrators group
            if admin_group not in user.groups.all():
                user.groups.add(admin_group)
                self.stdout.write(self.style.SUCCESS(f'Added "{username}" to Administrators group.'))
        else:
            # Create the Administrator user
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                is_staff=True,
                is_superuser=True,
                is_active=True
            )
            
            # Add to Administrators group
            user.groups.add(admin_group)
            
            # UserProfile will be automatically created by the signal
            self.stdout.write(self.style.SUCCESS(f'Created Administrator user with username "{username}".'))
            self.stdout.write(self.style.SUCCESS(f'Added "{username}" to Administrators group.'))
            
        # Verify the user has admin privileges
        user = User.objects.get(username=username)
        if not user.is_staff or not user.is_superuser:
            user.is_staff = True
            user.is_superuser = True
            user.save()
            self.stdout.write(self.style.SUCCESS(f'Updated admin privileges for "{username}".'))
        
        # Ensure user is in Administrators group
        if admin_group not in user.groups.all():
            user.groups.add(admin_group)
            self.stdout.write(self.style.SUCCESS(f'Added "{username}" to Administrators group.'))
        
        # Check if UserProfile exists
        try:
            profile = user.profile
            self.stdout.write(self.style.SUCCESS(f'UserProfile exists for "{username}".'))
        except UserProfile.DoesNotExist:
            profile = UserProfile.objects.create(user=user)
            self.stdout.write(self.style.SUCCESS(f'Created UserProfile for "{username}".'))

        # Print summary
        all_groups_in_db = list(Group.objects.values_list('name', flat=True))
        
        self.stdout.write(self.style.SUCCESS(
            f'\n=== Setup Complete ===\n'
            f'\nAdministrator account:\n'
            f'  Username: {username}\n'
            f'  Password: {password}\n'
            f'  Email: {email}\n'
            f'  is_staff: {user.is_staff}\n'
            f'  is_superuser: {user.is_superuser}\n'
            f'  groups: {list(user.groups.values_list("name", flat=True))}\n'
            f'\nAvailable roles in system:\n'
        ))
        for g in all_groups_in_db:
            self.stdout.write(f'  - {g}')
        
        self.stdout.write(self.style.SUCCESS(
            f'\nYou can now login and add other users with different roles!'
        ))

