import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DocumentUploadComponent, jsonValidator } from './document-upload.component';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { DocumentService } from '../services/document.service';

class MockDocumentService {
  uploadDocument() {
    return of('ok');
  }
}

describe('DocumentUploadComponent', () => {
  let component: DocumentUploadComponent;
  let fixture: ComponentFixture<DocumentUploadComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, DocumentUploadComponent],
      providers: [{ provide: DocumentService, useClass: MockDocumentService }]
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentUploadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('jsonValidator should accept valid JSON and reject invalid', () => {
    const controlValid: any = { value: '{"a":1}' };
    const controlInvalid: any = { value: '{a:1}' };
    expect(jsonValidator(controlValid)).toBeNull();
    expect(jsonValidator(controlInvalid)).toEqual({ invalidJson: true });
  });

  it('should format schema on blur when valid', () => {
    const raw = '{"name": "Bob","age":30}';
    (component.form.get('schema') as any).setValue(raw);
    component.onSchemaBlur();
    const after = (component.form.get('schema') as any).value;
    expect(after).toBe(JSON.stringify(JSON.parse(raw), null, 2));
  });

  it('submit should call service when form valid', () => {
    // set a fake file object and a valid schema
    const fakeFile = new File(['content'], 'test.txt', { type: 'text/plain' });
    (component.form.get('file') as any).setValue(fakeFile);
    (component.form.get('schema') as any).setValue('{"name":"A"}');

    spyOn((component as any).documentService, 'uploadDocument').and.returnValue(of('ok'));

    component.submit();
    expect((component as any).documentService.uploadDocument).toHaveBeenCalled();
    expect(component.uploading).toBeFalse();
    expect(component.responseText).toBe('ok');
  });

  it('submit should not call service when form invalid', () => {
    (component.form.get('file') as any).setValue(null);
    (component.form.get('schema') as any).setValue('{invalid}');
    spyOn((component as any).documentService, 'uploadDocument');
    component.submit();
    expect((component as any).documentService.uploadDocument).not.toHaveBeenCalled();
  });
});
