import { useCallback, useRef, useState } from 'react';

export interface ConditionQueryOptions {
  /** 默认每页条数，默认 10 */
  pageSize?: number;
}

export interface ConditionQuery {
  /** 输入框显示值（草稿）：由输入、键盘删除、清空图标写入 */
  draft: string;
  /** 已生效条件：列表渲染的唯一依据，仅由「查询」或「清空」写入 */
  applied: string;
  pageNo: number;
  pageSize: number;
  /** 输入框 onChange 统一入口（含清空图标触发的 onChange('')） */
  handleDraftChange: (value: string) => void;
  /** 「查询」按钮 / Enter：以当次草稿提交 */
  submit: () => void;
  /** 清空：草稿与已生效条件同时置空，分页回到第 1 页 */
  clear: () => void;
  /** 表格分页 / 每页条数变化 */
  handlePageChange: (pageNo: number, pageSize?: number) => void;
}

/** 条件归一化：前后空白不计入条件（AC-11） */
const normalize = (value: string): string => value.trim();

/**
 * 条件查询状态机（单一数据源）。
 *
 * - `draft`：输入框显示值；`applied`：真正驱动列表的条件。
 * - `commitApplied` 是**唯一**写 `applied` 的入口（INV-1），并同步重置分页（INV-4）。
 * - 草稿变为空时立即把 `applied` 置空（INV-2），因此不存在「输入框空、条件仍生效」的状态。
 */
export function useConditionQuery({
  pageSize: defaultPageSize = 10,
}: ConditionQueryOptions = {}): ConditionQuery {
  const [draft, setDraft] = useState('');
  const [applied, setApplied] = useState('');
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  // 同步镜像：提交时「当次读取」，避免事件处理器闭包捕获旧值（根因假设 H1）
  const draftRef = useRef('');
  const appliedRef = useRef('');

  /** 写 applied 的唯一入口：同步镜像 + 重置分页（INV-1 / INV-4） */
  const commitApplied = useCallback((next: string) => {
    appliedRef.current = next;
    setApplied(next);
    setPageNo(1);
  }, []);

  const handleDraftChange = useCallback(
    (value: string) => {
      draftRef.current = value;
      setDraft(value);
      // INV-2：草稿为空 ⇒ 已生效条件必须为空（键盘删空 / 清空图标 / IME 均走这里）
      if (normalize(value) === '' && appliedRef.current !== '') {
        commitApplied('');
      }
    },
    [commitApplied],
  );

  const submit = useCallback(() => {
    // 当次读取 ref，不读闭包里的 draft（H1 防护）
    commitApplied(normalize(draftRef.current));
  }, [commitApplied]);

  const clear = useCallback(() => {
    draftRef.current = '';
    setDraft('');
    commitApplied('');
  }, [commitApplied]);

  const handlePageChange = useCallback(
    (nextPageNo: number, nextPageSize?: number) => {
      if (nextPageSize && nextPageSize !== pageSize) {
        setPageSize(nextPageSize);
        setPageNo(1);
        return;
      }
      setPageNo(nextPageNo);
    },
    [pageSize],
  );

  return {
    draft,
    applied,
    pageNo,
    pageSize,
    handleDraftChange,
    submit,
    clear,
    handlePageChange,
  };
}