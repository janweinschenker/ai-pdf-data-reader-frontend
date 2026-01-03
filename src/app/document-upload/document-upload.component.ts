import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, ValidatorFn, AbstractControl, FormGroup } from '@angular/forms';
import { DocumentService } from '../services/document.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

/**
 * Validator that checks whether the control value is valid JSON.
 * Accepts empty values (leave that to required validator) so it can be combined.
 */
export const jsonValidator: ValidatorFn = (control: AbstractControl) => {
  const v = control.value;
  if (v == null || v === '') return null; // let required validator handle empties
  try {
    JSON.parse(v);
    return null;
  } catch {
    return { invalidJson: true };
  }
};

@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-document-upload',
  templateUrl: './document-upload.component.html',
  styleUrls: ['./document-upload.component.scss']
})
export class DocumentUploadComponent implements OnDestroy {
  form!: FormGroup;

  uploading = false;
  responseText?: string;
  responsePretty?: string; // pretty-printed JSON if response contains JSON
  errorText?: string;
  // preview URL for the selected file (object URL)
  // keep the raw object URL so we can revoke it
  rawFilePreviewUrl?: string;
  // sanitized version for resource contexts (iframe src)
  safeFilePreviewUrl?: SafeResourceUrl | null;

  constructor(private fb: FormBuilder, private documentService: DocumentService, private sanitizer: DomSanitizer) {
    this.form = this.fb.group({
      file: this.fb.control<File | null>(null, Validators.required),
      schema: this.fb.control<string>('', [Validators.required, Validators.minLength(3), jsonValidator])
    });
  }

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files.length ? input.files[0] : null;
    // patch with any to avoid strict typing issues
    (this.form as any).patchValue({ file });
    // manage preview url
    this.revokePreview();
    if (file && file.type) {
      // for images and PDFs we create an object URL for preview
      if (file.type.startsWith('image/') || file.type === 'application/pdf') {
        this.rawFilePreviewUrl = URL.createObjectURL(file);
        // sanitize for iframe/resource contexts
        this.safeFilePreviewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.rawFilePreviewUrl);
      }
    }
  }

  onSchemaBlur() {
    const control = this.form.get('schema') as any;
    if (!control) return;
    const v = control.value as string | null;
    if (!v) return;
    try {
      const parsed = JSON.parse(v);
      const formatted = JSON.stringify(parsed, null, 2);
      // set formatted value without emitting value change events (avoid loops)
      control.setValue(formatted, { emitEvent: false });
    } catch {
      // invalid JSON — leave as-is; validator will show an error
    }
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const file = (this.form.get('file')!.value) as File;
    const schemaRaw = (this.form.get('schema')!.value) as string;

    // normalize the schema: parse and re-stringify to ensure valid JSON is sent
    let schemaToSend = schemaRaw;
    try {
      const parsed = JSON.parse(schemaRaw);
      schemaToSend = JSON.stringify(parsed);
    } catch (e) {
      // Shouldn't happen because the validator prevents it, but guard defensively
      this.errorText = 'Schema is not valid JSON';
      return;
    }

    const payload = new FormData();
    payload.append('file', file, file.name);
    payload.append('schema', schemaToSend);

    this.uploading = true;
    this.responseText = undefined;
    this.responsePretty = undefined;
    this.errorText = undefined;

    this.documentService.uploadDocument(payload).subscribe({
      next: (res) => {
        // service returns text; try to parse as JSON and pretty-print
        this.responseText = res;
        try {
          const parsed = JSON.parse(res);
          this.responsePretty = JSON.stringify(parsed, null, 2);
        } catch {
          this.responsePretty = undefined; // not JSON, will show raw text
        }
        this.uploading = false;
      },
      error: (err) => {
        // try to extract JSON body if available
        const errMsg = err?.error ?? err?.message ?? 'Upload failed';
        if (typeof errMsg === 'string') {
          this.errorText = errMsg;
        } else {
          try {
            this.errorText = JSON.stringify(errMsg, null, 2);
          } catch {
            this.errorText = 'Upload failed';
          }
        }
        this.uploading = false;
      }
    });
  }

  revokePreview() {
    if (this.rawFilePreviewUrl) {
      try {
        URL.revokeObjectURL(this.rawFilePreviewUrl);
      } catch {
        // ignore
      }
      this.rawFilePreviewUrl = undefined;
    }
    this.safeFilePreviewUrl = undefined;
  }

  ngOnDestroy() {
    this.revokePreview();
  }
}
