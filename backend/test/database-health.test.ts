import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { isDatabaseReady } from '../src/config/database.js';

describe('database readiness', () => {
  it('reports unavailable when mongoose is disconnected', () => {
    expect(mongoose.connection.readyState).toBe(0);
    expect(isDatabaseReady()).toBe(false);
  });
});
