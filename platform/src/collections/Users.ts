import type { Access, CollectionConfig } from 'payload'
import { adminFieldOnly, adminsOnly, isAdmin, ROLES } from '../access/roles'

/** Nobody signed in = nothing at all, not a query for an empty id. */
const selfOrAdmin: Access = ({ req }) => (!req.user ? false : isAdmin(req.user as never) ? true : { id: { equals: req.user.id } })

/** Staff accounts only. Customer accounts (phase 2) will live in a separate table. */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', group: 'Company', description: 'Staff accounts and their roles.' },
  auth: {
    tokenExpiration: 60 * 60 * 8, // 8h working day
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
  },
  access: {
    create: adminsOnly,
    delete: adminsOnly,
    read: selfOrAdmin,
    update: selfOrAdmin,
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: ['parts-editor'],
      saveToJWT: true,
      options: ROLES.map((r) => ({ label: r, value: r })),
      access: { update: adminFieldOnly, create: adminFieldOnly },
    },
  ],
}
