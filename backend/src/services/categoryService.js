import Category from '../models/Category.js';

// Read-only reference data - every role needs the category list to create
// or make sense of a ticket, so there is no permission gate beyond being
// authenticated.
export async function listCategories() {
  return Category.find().sort({ name: 1 });
}
