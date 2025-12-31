import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable, catchError, throwError, map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
  private readonly uploadUrl = `${environment.apiBaseUrl.replace(/\/$/, '')}/document/upload`;

  constructor(private http: HttpClient) {}

  uploadDocument(formData: FormData): Observable<string> {
    return this.http.post(this.uploadUrl, formData, { responseType: 'text' }).pipe(
      map((res) => res as string),
      catchError((err: HttpErrorResponse) => {
        return throwError(() => err);
      })
    );
  }
}

