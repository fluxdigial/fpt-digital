import type { Role, Op, Data } from '../types';
import { can, type Permission } from '../config/permissions';

const DRAFT_APPROVALS = new Set(['Lên ý tưởng', 'Chờ duyệt']);

// Trả về lý do từ chối, hoặc null nếu được phép.
export function forbidden(role: Role, op: Op, old: Data | null, effective?: Permission[]): string | null {
  const deny = (p: Permission, msg: string) => (can(role, p, effective) ? null : msg);
  if (op.c === 'articles') {
    if (!op.data) return deny('article.delete', 'Bạn không có quyền xóa bài viết');
    const base = old ? deny('article.edit', 'Bạn không có quyền sửa bài viết') : deny('article.create', 'Bạn không có quyền thêm bài viết');
    if (base) return base;
    return (op.data.deadline ?? '') !== (old?.deadline ?? '') ? deny('article.deadline', 'Bạn không có quyền sửa deadline') : null;
  }
  if (!op.data) return deny('ads.delete', 'Bạn không có quyền xóa mục quảng cáo');
  if (old && onlyNewComments(old, op.data)) return deny('comment', 'Bạn không có quyền nhận xét');
  const base = deny('ads.edit', 'Bạn không có quyền sửa quảng cáo');
  if (base) return base;
  const oldApproval = String(old?.approval ?? 'Chờ duyệt');
  const nextApproval = String(op.data.approval ?? 'Chờ duyệt');
  if (nextApproval !== oldApproval) {
    const isSafeDraft = DRAFT_APPROVALS.has(nextApproval) && (!old || DRAFT_APPROVALS.has(oldApproval));
    if (!isSafeDraft) return deny('ads.approve', 'Bạn không có quyền xét duyệt');
  }
  return null;
}

// true nếu chỉ thêm nhận xét, giữ nguyên nội dung và nhận xét cũ.
function onlyNewComments(old: Data, next: Data) {
  const { comments: a = [], ...x } = old as Data & { comments?: unknown[] };
  const { comments: b = [], ...y } = next as Data & { comments?: unknown[] };
  return JSON.stringify(x) === JSON.stringify(y) && JSON.stringify(b.slice(0, a.length)) === JSON.stringify(a);
}
