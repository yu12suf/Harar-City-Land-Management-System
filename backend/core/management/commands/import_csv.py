from django.core.management.base import BaseCommand
from django.db import transaction
from core.models import Record
import csv
import os

class Command(BaseCommand):
    help = 'Import records from CSV file'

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

        with open(csv_file, 'r', encoding='utf-8', errors='ignore') as file:
            reader = csv.DictReader(file)
            
            for row in reader:
                try:
                    # Create a dictionary with only the data fields
                    record_data = {}
                    for field in data_fields:
                        if field in row:
                            value = row[field].strip() if row[field] else ''
                            record_data[field] = value if value else None
                    
                    # Create the record
                    record = Record(**record_data)
                    record.save()
                    records_created += 1
                    
                    if records_created % 100 == 0:
                        self.stdout.write(f'Created {records_created} records...')
                        
                except Exception as e:
                    self.stdout.write(self.style.WARNING(f'Error creating record: {e}'))
                    records_skipped += 1
                    continue

        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully imported {records_created} records. Skipped {records_skipped} records.'
            )
        ) 