import { prisma } from '../db.js';
import { asyncHandler } from '../utils.js';
import { categorySchema } from '../validators/schemas.js';

export const listCategories = asyncHandler(async (req, res) => {
  const rows = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  const map = new Map(rows.map(c => [c.id, { ...c, children: [] }]));
  const tree = [];
  for (const item of map.values()) {
    if (item.parentId && map.has(item.parentId)) map.get(item.parentId).children.push(item);
    else tree.push(item);
  }
  res.json(tree);
});
export const createCategory = asyncHandler(async (req, res) => {
  const input = categorySchema.parse(req.body);
  if (input.parentId && !(await prisma.category.findUnique({ where: { id: input.parentId } }))) return res.status(400).json({ message: 'Parent category not found' });
  const category = await prisma.category.create({ data: input });
  res.status(201).json(category);
});
export const deleteCategory = asyncHandler(async (req, res) => {
  const used = await prisma.event.count({ where: { categoryId: req.params.id } });
  const children = await prisma.category.count({ where: { parentId: req.params.id } });
  if (used || children) return res.status(409).json({ message: 'Move child categories/events before deleting this category' });
  await prisma.category.delete({ where: { id: req.params.id } });
  res.json({ message: 'Category deleted' });
});
