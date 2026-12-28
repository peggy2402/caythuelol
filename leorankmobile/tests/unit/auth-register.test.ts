import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  evaluatePasswordStrength,
  validateRegisterForm,
} from '@/features/authentication/services/register-validation';
import { resolveRouteGuardRedirect } from '@/features/onboarding/services/startup-routing';

describe('Mobile Registration Validation & Route Guard', () => {
  it('accepts valid registration input matching backend rules', () => {
    const err = validateRegisterForm({
      username: 'proplayer99',
      email: 'player99@leorankgg.vn',
      phoneNumber: '0987654321',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });
    assert.equal(err, null);
  });

  it('rejects invalid username, email, phone, short password, and mismatched confirmation', () => {
    assert.ok(
      validateRegisterForm({
        username: 'ab',
        email: 'ok@gmail.com',
        phoneNumber: '0987654321',
        password: 'Password1!',
        confirmPassword: 'Password1!',
      })
    );
    assert.ok(
      validateRegisterForm({
        username: 'quốc việt',
        email: 'ok@gmail.com',
        phoneNumber: '0987654321',
        password: 'Password1!',
        confirmPassword: 'Password1!',
      })
    );
    assert.ok(
      validateRegisterForm({
        username: 'player99',
        email: 'invalid-email',
        phoneNumber: '0987654321',
        password: 'Password1!',
        confirmPassword: 'Password1!',
      })
    );
    assert.ok(
      validateRegisterForm({
        username: 'player99',
        email: 'ok@gmail.com',
        phoneNumber: '012345',
        password: 'Password1!',
        confirmPassword: 'Password1!',
      })
    );
    assert.ok(
      validateRegisterForm({
        username: 'player99',
        email: 'ok@gmail.com',
        phoneNumber: '0987654321',
        password: '12345',
        confirmPassword: '12345',
      })
    );
    assert.ok(
      validateRegisterForm({
        username: 'player99',
        email: 'ok@gmail.com',
        phoneNumber: '0987654321',
        password: 'Password1!',
        confirmPassword: 'Password2!',
      })
    );
  });

  it('evaluates password strength across weak, medium, and strong tiers', () => {
    assert.equal(evaluatePasswordStrength('').level, 0);
    assert.equal(evaluatePasswordStrength('12345').level, 1);
    assert.equal(evaluatePasswordStrength('abc123').level, 2);
    assert.equal(evaluatePasswordStrength('LeoRank@2026').level, 3);
  });

  it('allows unauthenticated users who completed onboarding to stay on /(auth)/register', () => {
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: false,
        hasCompletedOnboarding: true,
        firstSegment: '(auth)',
        secondSegment: 'register',
      }),
      null
    );

    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: false,
        hasCompletedOnboarding: false,
        firstSegment: '(auth)',
        secondSegment: 'register',
      }),
      '/(auth)/onboarding'
    );

    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: true,
        hasCompletedOnboarding: true,
        firstSegment: '(auth)',
        secondSegment: 'register',
      }),
      '/(tabs)'
    );
  });
});
