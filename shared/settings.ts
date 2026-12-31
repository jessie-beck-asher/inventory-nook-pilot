// Settings that aren't secret and are the same in every environment.
// Secrets and anything that differs between local, staging and live go in
// runtimeConfig (nuxt.config.ts) and .env instead.
//
// This is a plain file, not Nuxt's app.config, so the cleanup rules and their
// unit tests can import it without Nuxt running.
//
// Every setting gets a one-line comment saying why it's there.

import type { ApiRule } from './access'

export const settings = {
  // Who can use each group of server routes. A route that isn't listed is owner-only.
  apiRules: [
    { path: '/api/books', view: 'everyone', change: 'canEditItems' },
    // Only brings our copy up to date with Square, so anyone who can see the list can use it.
    { path: '/api/book-index/check', view: 'everyone', change: 'everyone' },
    // Only reads for now, so nobody but owners can change anything here.
    { path: '/api/events', view: 'everyone', change: 'owner' },
  ] as ApiRule[],

  // How many days a pick-a-password link works. Long enough that an email can sit unread for a bit.
  linkDays: 3,

  // How many days we keep a copy of an item from before the app changed it.
  undoDays: 90,

  // The version of Square's API we built for. Square's changelog says what a newer one changes.
  squareVersion: '2026-12-16',

  // What the app asks for when a store connects to Square. Changing it means every store has to connect again.
  squarePermissions: [
    'ITEMS_READ',
    'ITEMS_WRITE',
    'INVENTORY_READ',
    'ORDERS_READ',
    'CUSTOMERS_READ',
    'PAYMENTS_READ',
    'PAYMENTS_WRITE',
    'GIFTCARDS_READ',
    'GIFTCARDS_WRITE',
    'MERCHANT_PROFILE_READ',
  ],

  // Who the app's emails come from. The part after @ has to be the domain set up in Resend.
  emailFrom: 'Inventory Nook <hello@mail.inventorynook.com>',
} as const
