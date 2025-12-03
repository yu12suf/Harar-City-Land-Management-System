from django.core.management.base import BaseCommand
from django.db import connection
from django.db.utils import OperationalError

class Command(BaseCommand):
    help = 'Fix database constraints for the Record model'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS('Starting database constraint fixes...'))
        
        with connection.cursor() as cursor:
            try:
                # Check if the column exists and has NOT NULL constraint
                cursor.execute("""
                    SELECT column_name, is_nullable 
                    FROM information_schema.columns 
                    WHERE table_name = 'core_record' 
                    AND column_name = 'FolderNumber'
                """)
                
                result = cursor.fetchone()
                if result:
                    column_name, is_nullable = result
                    self.stdout.write(f"Current FolderNumber column: nullable = {is_nullable}")
                    
                    if is_nullable == 'NO':
                        self.stdout.write('Removing NOT NULL constraint from FolderNumber column...')
                        cursor.execute("""
                            ALTER TABLE core_record 
                            ALTER COLUMN "FolderNumber" DROP NOT NULL
                        """)
                        self.stdout.write(self.style.SUCCESS('Successfully removed NOT NULL constraint from FolderNumber'))
                    else:
                        self.stdout.write('FolderNumber column is already nullable')
                else:
                    self.stdout.write(self.style.WARNING('FolderNumber column not found'))
                
                # Check for other potentially problematic columns
                problematic_columns = [
                    'Row', 'ShelfNumber', 'sortingNumber', 'ExistingArchiveCode',
                    'PhoneNumber', 'NationalId', 'spaceSize', 'InvoiceNumber',
                    'FirstAmount', 'InvoiceNumber2', 'SecondAmount', 'filePath',
                    'InvoiceNumber3', 'ThirdAmount'
                ]
                
                for column in problematic_columns:
                    cursor.execute(f"""
                        SELECT column_name, is_nullable 
                        FROM information_schema.columns 
                        WHERE table_name = 'core_record' 
                        AND column_name = '{column}'
                    """)
                    
                    result = cursor.fetchone()
                    if result:
                        column_name, is_nullable = result
                        if is_nullable == 'NO':
                            self.stdout.write(f'Removing NOT NULL constraint from {column} column...')
                            cursor.execute(f"""
                                ALTER TABLE core_record 
                                ALTER COLUMN "{column}" DROP NOT NULL
                            """)
                            self.stdout.write(self.style.SUCCESS(f'Successfully removed NOT NULL constraint from {column}'))
                
                # Check if RecordHolder table exists, if not create it
                cursor.execute("""
                    SELECT EXISTS (
                        SELECT FROM information_schema.tables 
                        WHERE table_name = 'core_recordholder'
                    )
                """)
                
                if not cursor.fetchone()[0]:
                    self.stdout.write('Creating RecordHolder table...')
                    cursor.execute("""
                        CREATE TABLE core_recordholder (
                            id BIGSERIAL PRIMARY KEY,
                            record_id INTEGER NOT NULL REFERENCES core_record(id),
                            user_id INTEGER REFERENCES auth_user(id),
                            department VARCHAR(255),
                            checked_out_at TIMESTAMP WITH TIME ZONE NOT NULL,
                            checked_in_at TIMESTAMP WITH TIME ZONE,
                            reason TEXT,
                            status VARCHAR(32) NOT NULL DEFAULT 'checked_out'
                        )
                    """)
                    self.stdout.write(self.style.SUCCESS('Successfully created RecordHolder table'))
                
                # Check if Notification table exists, if not create it
                cursor.execute("""
                    SELECT EXISTS (
                        SELECT FROM information_schema.tables 
                        WHERE table_name = 'core_notification'
                    )
                """)
                
                if not cursor.fetchone()[0]:
                    self.stdout.write('Creating Notification table...')
                    cursor.execute("""
                        CREATE TABLE core_notification (
                            id BIGSERIAL PRIMARY KEY,
                            recipient_id INTEGER NOT NULL REFERENCES auth_user(id),
                            sender_id INTEGER REFERENCES auth_user(id),
                            notification_type VARCHAR(32) NOT NULL,
                            title VARCHAR(255) NOT NULL,
                            message TEXT NOT NULL,
                            record_id INTEGER REFERENCES core_record(id),
                            read BOOLEAN NOT NULL DEFAULT FALSE,
                            created_at TIMESTAMP WITH TIME ZONE NOT NULL
                        )
                    """)
                    self.stdout.write(self.style.SUCCESS('Successfully created Notification table'))
                
                self.stdout.write(self.style.SUCCESS('Database constraint fixes completed successfully!'))
                
            except OperationalError as e:
                self.stdout.write(self.style.ERROR(f'Database error: {e}'))
            except Exception as e:
                self.stdout.write(self.style.ERROR(f'Unexpected error: {e}')) 