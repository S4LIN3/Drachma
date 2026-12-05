export const EXPENSE_CATEGORIES = [
  { id: 'food', label: 'Food & Dining', dotColor: '#C2711C' },
  { id: 'transportation', label: 'Transportation', dotColor: '#3B6E8C' },
  { id: 'shopping', label: 'Shopping', dotColor: '#7C5C8A' },
  { id: 'bills', label: 'Bills & Utilities', dotColor: '#8C6D46' },
  { id: 'entertainment', label: 'Entertainment', dotColor: '#B4535A' },
  { id: 'personal', label: 'Personal Care', dotColor: '#5A7A68' },
  { id: 'household', label: 'Household', dotColor: '#6D7278' },
  { id: 'other', label: 'Other', dotColor: '#8E939B' },
];

export const getCategoryMeta = (categoryId) => {
  return EXPENSE_CATEGORIES.find((c) => c.id === categoryId) || EXPENSE_CATEGORIES[7];
};
