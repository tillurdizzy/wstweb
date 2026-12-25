import { Component, Input, OnInit, OnDestroy, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { MessageService } from 'primeng/api';
import { SupabaseService } from '../../services/supabase.service';
import { ImageUploadService } from '../../services/image-upload.service';

@Component({
  selector: 'app-portal-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ButtonModule, TextareaModule, SelectModule],
  templateUrl: './portal-form.component.html',
  styleUrls: ['./portal-form.component.scss'],
})
export class PortalFormComponent implements OnInit, OnDestroy {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() descriptionLabel = 'Description';
  @Input() descriptionPlaceholder = 'Describe the details clearly...';
  @Input({ required: true }) tableName: 'work_orders' | 'forms' = 'forms';
  @Input() formType: string | null = null;
  @Input() storageBucket: 'work_orders' | 'forms' = 'forms';
  @Input() allowPhoto = true;
  @Input() submitDisabled = false;
  @Input() advisoryText =
    'This website is not the official Association site. These forms are for demonstration only and are not submitted to Management.';

  ownerId: string | null = null;
  ownerName = '';
  ownerPhone = '';
  ownerEmail = '';
  units: { label: string; value: number }[] = [];
  selectedUnit: number | null = null;

  description = '';
  descriptionTouched = false;
  isDemo = false;
  loadingUser = true;
  submitting = false;
  compressingPhoto = false;

  selectedPhotoFile: File | null = null;
  photoPreviewUrl: string | null = null;
  photoSizeLabel = '';

  @ViewChild('photoFile') photoFileInput?: ElementRef<HTMLInputElement>;
  @ViewChild('cameraFile') cameraFileInput?: ElementRef<HTMLInputElement>;

  private supabaseService = inject(SupabaseService);
  private imageUploadService = inject(ImageUploadService);
  private messageService = inject(MessageService);
  private router = inject(Router);

  async ngOnInit() {
    await this.loadUserData();
  }

  ngOnDestroy() {
    this.revokePreviewUrl();
  }

  private async loadUserData() {
    this.loadingUser = true;
    try {
      let user: any = null;
      try {
        const res = await this.supabaseService.getUser();
        user = res.data?.user ?? null;
      } catch {
        user = null;
      }

      if (!user) {
        this.isDemo = true;
        this.ownerName = 'Alex Rivera (Sample)';
        this.ownerPhone = '(713) 555-0142';
        this.ownerEmail = 'sample.owner@example.com';
        this.units = [{ label: 'Unit 101 (Sample)', value: 101 }];
        this.selectedUnit = 101;
        return;
      }

      this.isDemo = false;
      const { data: owner, error } = await this.supabaseService.client
        .from('owners')
        .select('owner_id, firstname, lastname, cell, email, uuid')
        .eq('uuid', user.id)
        .maybeSingle();

      if (error || !owner) {
        this.ownerName = user.email || 'Owner';
        this.ownerEmail = user.email || '';
        return;
      }

      this.ownerId = owner.owner_id;
      this.ownerName = `${owner.firstname || ''} ${owner.lastname || ''}`.trim() || owner.email || 'Owner';
      this.ownerPhone = owner.cell || '';
      this.ownerEmail = owner.email || '';

      const { data: unitRows } = await this.supabaseService.client
        .from('unit_owners')
        .select('unit')
        .eq('owner_id', owner.owner_id)
        .order('unit', { ascending: true });

      if (unitRows && unitRows.length > 0) {
        this.units = unitRows.map((row) => ({
          label: `Unit ${row.unit}`,
          value: row.unit,
        }));
        this.selectedUnit = unitRows[0].unit;
      }
    } catch (err) {
      console.error('Error loading user data for form:', err);
    } finally {
      this.loadingUser = false;
    }
  }

  openGalleryPicker() {
    this.photoFileInput?.nativeElement.click();
  }

  openCameraPicker() {
    this.cameraFileInput?.nativeElement.click();
  }

  async onPhotoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const rawFile = input.files?.[0];
    input.value = '';
    if (!rawFile) return;

    this.compressingPhoto = true;
    try {
      const compressed = await this.imageUploadService.compressForMobileUpload(rawFile);
      this.revokePreviewUrl();
      this.selectedPhotoFile = compressed.file;
      this.photoPreviewUrl = URL.createObjectURL(compressed.file);
      this.photoSizeLabel = this.imageUploadService.formatFileSize(compressed.compressedBytes);
    } catch {
      this.messageService.add({
        severity: 'error',
        summary: 'Photo Error',
        detail: 'Could not read the selected photo. Please try another image.',
      });
    } finally {
      this.compressingPhoto = false;
    }
  }

  removePhoto() {
    this.revokePreviewUrl();
    this.selectedPhotoFile = null;
    this.photoSizeLabel = '';
  }

  private revokePreviewUrl() {
    if (this.photoPreviewUrl) {
      URL.revokeObjectURL(this.photoPreviewUrl);
      this.photoPreviewUrl = null;
    }
  }

  async submit() {
    if (this.isDemo) {
      this.messageService.add({
        severity: 'info',
        summary: 'Demo Preview Only',
        detail: 'Nothing was sent. Once this becomes the official WST portal and you sign in, forms will submit directly to Management.',
      });
      return;
    }

    if (this.submitDisabled || this.submitting) return;

    this.descriptionTouched = true;
    const trimmed = this.description.trim();
    if (!trimmed) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Description Required',
        detail: 'Please enter a brief description before submitting.',
      });
      return;
    }

    this.submitting = true;
    try {
      let photoUrl: string | null = null;
      if (this.allowPhoto && this.selectedPhotoFile) {
        const fileName = this.selectedPhotoFile.name.includes('-')
          ? this.selectedPhotoFile.name
          : `${Date.now()}-${this.selectedPhotoFile.name}`;

        const { data, error } = await this.supabaseService.uploadFile(
          this.storageBucket,
          fileName,
          this.selectedPhotoFile
        );
        if (error) {
          throw new Error(error.message || 'Failed to upload photo');
        }
        photoUrl = data;
      }

      const payload: Record<string, unknown> = {
        name: this.ownerName,
        phone: this.ownerPhone,
        email: this.ownerEmail,
        unit: this.selectedUnit,
        description: trimmed,
        photo: photoUrl,
        owner_id: this.ownerId,
      };

      if (this.tableName === 'forms') {
        payload['type'] = this.formType;
        payload['category'] = null;
      }

      const { error } = await this.supabaseService.client.from(this.tableName).insert(payload);
      if (error) {
        throw new Error(error.message || 'Submission failed');
      }

      this.messageService.add({
        severity: 'success',
        summary: 'Submitted',
        detail: `${this.title} submitted successfully!`,
      });
      this.description = '';
      this.descriptionTouched = false;
      this.removePhoto();
    } catch (err) {
      this.messageService.add({
        severity: 'error',
        summary: 'Submission Failed',
        detail: err instanceof Error ? err.message : 'Unable to submit right now. Please try again.',
      });
    } finally {
      this.submitting = false;
    }
  }

  cancel() {
    this.router.navigate(['/home']);
  }
}
