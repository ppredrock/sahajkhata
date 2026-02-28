/**
 * Sahaj Khata - Contact Service
 *
 * Business logic for managing contacts (suppliers, customers, or both).
 * Contacts are the backbone of the udhar (credit) book and can be linked
 * to galla (cash book) entries as well.
 */

import { eq, and, desc, like, asc } from 'drizzle-orm';
import { db } from '@/src/db/client';
import { contacts } from '@/src/db/schema';
import type { InferSelectModel } from 'drizzle-orm';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Contact = InferSelectModel<typeof contacts>;

export type ContactType = 'supplier' | 'customer' | 'both';

export type ContactInput = {
  name: string;
  phone?: string;
  type: ContactType;
  notes?: string;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a v4-style UUID without external dependencies.
 * Safe for React Native environments where `crypto.randomUUID` may not exist.
 */
const generateId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// ---------------------------------------------------------------------------
// Service functions
// ---------------------------------------------------------------------------

/**
 * Add a new contact.
 * @returns The generated UUID of the new contact.
 */
export async function addContact(data: ContactInput): Promise<string> {
  const id = generateId();
  const now = new Date();

  await db.insert(contacts).values({
    id,
    name: data.name,
    phone: data.phone ?? null,
    type: data.type,
    notes: data.notes ?? null,
    createdAt: now,
    updatedAt: now,
    isDeleted: false,
  });

  return id;
}

/**
 * Update an existing contact.
 * Only the supplied fields are changed; `updatedAt` is always refreshed.
 */
export async function updateContact(
  id: string,
  data: Partial<ContactInput>,
): Promise<void> {
  const now = new Date();

  await db
    .update(contacts)
    .set({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.phone !== undefined && { phone: data.phone }),
      ...(data.type !== undefined && { type: data.type }),
      ...(data.notes !== undefined && { notes: data.notes }),
      updatedAt: now,
    })
    .where(eq(contacts.id, id));
}

/**
 * Soft-delete a contact (set isDeleted = true).
 */
export async function deleteContact(id: string): Promise<void> {
  const now = new Date();

  await db
    .update(contacts)
    .set({
      isDeleted: true,
      updatedAt: now,
    })
    .where(eq(contacts.id, id));
}

/**
 * Fetch a single contact by ID (non-deleted only).
 */
export async function getContact(id: string): Promise<Contact | undefined> {
  const result = await db
    .select()
    .from(contacts)
    .where(and(eq(contacts.id, id), eq(contacts.isDeleted, false)))
    .limit(1);

  return result[0];
}

/**
 * Fetch all non-deleted contacts, optionally filtered by type.
 * Results are ordered by name ascending for easy browsing.
 */
export async function getAllContacts(type?: ContactType): Promise<Contact[]> {
  if (type) {
    return db
      .select()
      .from(contacts)
      .where(
        and(
          eq(contacts.type, type),
          eq(contacts.isDeleted, false),
        ),
      )
      .orderBy(asc(contacts.name));
  }

  return db
    .select()
    .from(contacts)
    .where(eq(contacts.isDeleted, false))
    .orderBy(asc(contacts.name));
}

/**
 * Search contacts by name using SQL LIKE (case-insensitive).
 * Wraps the query in `%...%` so partial matches are found.
 * Useful for the search bar in the contacts screen.
 */
export async function searchContacts(query: string): Promise<Contact[]> {
  const pattern = `%${query}%`;

  return db
    .select()
    .from(contacts)
    .where(
      and(
        like(contacts.name, pattern),
        eq(contacts.isDeleted, false),
      ),
    )
    .orderBy(asc(contacts.name));
}

/**
 * Find a contact by name - supports exact match first, then fuzzy (LIKE) fallback.
 * Designed for voice input scenarios where the user speaks a contact name.
 * Returns the best single match or undefined if nothing is found.
 */
export async function getContactByName(
  name: string,
): Promise<Contact | undefined> {
  // Try exact match first (case-insensitive via LIKE with no wildcards)
  const exactResult = await db
    .select()
    .from(contacts)
    .where(
      and(
        like(contacts.name, name),
        eq(contacts.isDeleted, false),
      ),
    )
    .limit(1);

  if (exactResult.length > 0) {
    return exactResult[0];
  }

  // Fall back to fuzzy match
  const fuzzyResult = await db
    .select()
    .from(contacts)
    .where(
      and(
        like(contacts.name, `%${name}%`),
        eq(contacts.isDeleted, false),
      ),
    )
    .orderBy(asc(contacts.name))
    .limit(1);

  return fuzzyResult[0];
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const contactService = {
  addContact,
  updateContact,
  deleteContact,
  getContact,
  getAllContacts,
  searchContacts,
  getContactByName,
};
