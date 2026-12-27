import { provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Portfolio } from './app/portfolio';

bootstrapApplication(Portfolio, {
  providers: [provideHttpClient(), provideZonelessChangeDetection()],
}).catch((error: unknown) => console.error(error));
