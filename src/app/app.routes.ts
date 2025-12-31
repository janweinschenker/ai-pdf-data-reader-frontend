import { Routes } from '@angular/router';
import { DocumentUploadComponent } from './document-upload/document-upload.component';

export const routes: Routes = [
  { path: '', redirectTo: 'upload', pathMatch: 'full' },
  { path: 'upload', component: DocumentUploadComponent }
];
