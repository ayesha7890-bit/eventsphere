// Ye tests database ke bagair chalte hain (sirf schema rules check hote hain)
const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const User = require('../models/user');
const Expo = require('../models/expo');
const Booth = require('../models/Booth');
const Session = require('../models/Session');
const ExhibitorRegistration = require('../models/ExhibitorRegistration');

const id = () => new mongoose.Types.ObjectId();

test('User: role must be admin, exhibitor or attendee', () => {
  const bad = new User({ name: 'A', email: 'a@a.com', password: 'secret1', role: 'hacker' });
  assert.ok(bad.validateSync().errors.role);
  const ok = new User({ name: 'A', email: 'a@a.com', password: 'secret1' });
  assert.equal(ok.role, 'attendee'); // default
  assert.equal(ok.validateSync(), undefined);
});

test('User: password needs at least 6 characters', () => {
  const bad = new User({ name: 'A', email: 'a@a.com', password: '123' });
  assert.ok(bad.validateSync().errors.password);
});

test('Registration: status is only pending, approved or rejected', () => {
  const base = {
    user: id(), expo: id(), companyName: 'X', companyDescription: 'Y', category: 'Software',
    productsServices: ['a'], contactPerson: 'P', contactEmail: 'p@x.com', contactPhone: '1',
    preferredBoothSize: 'small'
  };
  const reg = new ExhibitorRegistration(base);
  assert.equal(reg.status, 'pending'); // default
  assert.equal(reg.validateSync(), undefined);

  const bad = new ExhibitorRegistration({ ...base, status: 'done' });
  assert.ok(bad.validateSync().errors.status);
});

test('Booth: code is saved in upper case and size is limited', () => {
  const booth = new Booth({ expo: id(), code: 'a1' });
  assert.equal(booth.code, 'A1');
  assert.equal(booth.size, 'medium');
  const bad = new Booth({ expo: id(), code: 'A2', size: 'huge' });
  assert.ok(bad.validateSync().errors.size);
});

test('Expo: title, location and dates are required', () => {
  const errors = new Expo({}).validateSync().errors;
  ['title', 'description', 'location', 'startDate', 'endDate'].forEach((f) => assert.ok(errors[f], f));
});

test('Session: needs expo, title, room and times', () => {
  const errors = new Session({}).validateSync().errors;
  ['expo', 'title', 'room', 'startTime', 'endTime'].forEach((f) => assert.ok(errors[f], f));
});
