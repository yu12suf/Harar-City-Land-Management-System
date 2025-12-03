from django.core.management.base import BaseCommand
from django.db import transaction
from core.models import Record
import csv
import os
from datetime import datetime

class Command(BaseCommand):
    help = 'Import new records from CSV file'

    def add_arguments(self, parser):
        parser.add_argument('csv_file', type=str, help='Path to the CSV file')

    def handle(self, *args, **options):
        csv_file = options['csv_file']
        
        if not os.path.exists(csv_file):
            self.stdout.write(self.style.ERROR(f'File {csv_file} does not exist'))
            return

        # Data fields from the Record model (excluding Django auto-generated fields)
        data_fields = [
            'UPIN', 'PropertyOwnerName', 'ServiceOfEstate', 'placeLevel', 'possessionStatus',
            'kebele', 'proofOfPossession', 'DebtRestriction', 'FolderNumber', 'Row',
            'ShelfNumber', 'sortingNumber', 'ExistingArchiveCode', 'PhoneNumber', 'NationalId',
            'spaceSize', 'InvoiceNumber', 'FirstAmount', 'InvoiceNumber2', 'SecondAmount',
            'filePath', 'InvoiceNumber3', 'ThirdAmount', 'LastTaxPaymtDate', 'unpaidTaxDebt',
            'lastDatePayPropTax', 'unpaidPropTaxDebt', 'EndLeasePayPeriod', 'unpaidLeaseDebt',
            'NumberOfPages'
        ]

        records_created = 0
        records_skipped = 0
        duplicates_skipped = 0
        error_count = 0

        self.stdout.write(f"Starting import from {csv_file}")
        
        with open(csv_file, 'r', encoding='utf-8', errors='ignore') as file:
            reader = csv.DictReader(file)
            self.stdout.write(f"CSV headers: {reader.fieldnames}")
            
            for row_num, row in enumerate(reader, 1):
                try:
                    # Check if ExistingArchiveCode already exists
                    archive_code = row.get('ExistingArchiveCode', '').strip()
                    if archive_code and Record.objects.filter(ExistingArchiveCode=archive_code).exists():
                        duplicates_skipped += 1
                        if duplicates_skipped <= 3:
                            self.stdout.write(self.style.WARNING(f'Skipping duplicate ExistingArchiveCode: {archive_code}'))
                        elif duplicates_skipped == 4:
                            self.stdout.write(self.style.WARNING('... (showing only first 3 duplicates)'))
                        continue
                    
                    # Create a dictionary with only the data fields we want
                    record_data = {}
                    
                    # Only process fields that are in our data_fields list
                    for field in data_fields:
                        if field in row:
                            value = row[field].strip() if row[field] else ''
                            
                            # Handle date fields (now CharField, so just assign string)
                            if field in ['LastTaxPaymtDate', 'lastDatePayPropTax', 'EndLeasePayPeriod']:
                                pass # Now handled as CharField directly

                            # Handle decimal fields (now CharField, so just assign string)
                            elif field in ['unpaidTaxDebt', 'unpaidPropTaxDebt', 'unpaidLeaseDebt']:
                                pass # Now handled as CharField directly

                            # Handle integer fields (now CharField, so just assign string)
                            elif field in ['NumberOfPages']:
                                pass # Now handled as CharField directly
                            
                            # Handle string fields
                            else:
                                value = value if value else None
                            
                            record_data[field] = value
                    
                    # Create the record
                    record = Record(**record_data)
                    record.save()
                    records_created += 1
                    
                    if records_created % 100 == 0:
                        self.stdout.write(f'Created {records_created} records...')
                        
                except Exception as e:
                    error_count += 1
                    if error_count <= 5:  # Only show first 5 errors
                        self.stdout.write(self.style.WARNING(f'Error at row {row_num}: {e}'))
                        # Show only the data fields we're trying to import
                        filtered_row = {k: v for k, v in row.items() if k in data_fields}
                        self.stdout.write(self.style.WARNING(f'Filtered row data: {filtered_row}'))
                    elif error_count == 6:
                        self.stdout.write(self.style.WARNING('... (showing only first 5 errors)'))
                    records_skipped += 1
                    continue

        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully imported {records_created} records. Skipped {records_skipped} records. Duplicates skipped: {duplicates_skipped}'
            )
        ) 