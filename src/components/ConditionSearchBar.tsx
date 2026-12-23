import { useRef } from 'react';
import type { CSSProperties, ChangeEvent, ReactNode, SyntheticEvent } from 'react';
import { Button, Flex, Input, Typography } from 'antd';
import type { InputRef } from 'antd';
import { SearchOutlined } from '@ant-design/icons';

const { Text } = Typography;

/** 仅读屏可见的文本：给 antd 清空按钮补可访问名称（AC-A2） */
const srOnly: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

export interface ConditionSearchBarProps {
  /** 输入框可访问名称，如「条件查询」（AC-A1）；同时用于清空按钮名称「清空条件查询」 */
  ariaLabel: string;
  placeholder: string;
  /** 草稿值（受控） */
  value: string;
  onChange: (value: string) => void;
  /** 「查询」：提交当前草稿 */
  onSearch: () => void;
  /** 「清空」：草稿 + 已生效条件同时置空 */
  onClear: () => void;
  /** 结果文案，始终渲染进 role="status" 区域（AC-A5） */
  resultText: string;
  /** 组合条件（如 Dictation 的范围/正确率 Select），不参与文本清空（AC-12） */
  extra?: ReactNode;
  /** 输入框最大宽度（px），默认 320 */
  inputMaxWidth?: number;
}

export default function ConditionSearchBar({
  ariaLabel,
  placeholder,
  value,
  onChange,
  onSearch,
  onClear,
  resultText,
  extra,
  inputMaxWidth = 320,
}: ConditionSearchBarProps) {
  const inputRef = useRef<InputRef>(null);
  // 组合态标记：清空发生在组合态时，丢弃 IME 结束回填的旧文本（AC-03，机理见 design §6.2）
  const composingRef = useRef(false);
  const clearedDuringCompositionRef = useRef(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (clearedDuringCompositionRef.current) {
      if (composingRef.current) {
        // 组合态回灌：丢弃，保持空值
        if (e.target.value !== '') e.target.value = '';
        onChange('');
        return;
      }
      // 自愈：非组合态的正常输入不再拦截（防止标志位卡死）
      clearedDuringCompositionRef.current = false;
    }
    onChange(e.target.value);
  };

  const handleClear = () => {
    // 清空即重置：草稿与已生效条件同时置空（INV-2），由 onClear → hook.clear() 完成
    if (composingRef.current) clearedDuringCompositionRef.current = true;
    onClear();
    inputRef.current?.focus(); // AC-A3：清空后焦点保留在输入框（组件本身也会 focus，这里兜底）
  };

  const handleCompositionEnd = (e: SyntheticEvent<HTMLInputElement>) => {
    // 组合结束时浏览器可能把清空前的候选文本写回 DOM；rc-input 在该路径上不会回调
    // onChange（值未变化时提前 return），因此这里显式复位 DOM 值并同步状态，避免旧文本回灌（AC-03）。
    if (clearedDuringCompositionRef.current && e.currentTarget.value !== '') {
      e.currentTarget.value = '';
      onChange('');
    }
    composingRef.current = false;
    clearedDuringCompositionRef.current = false;
  };

  return (
    <Flex
      wrap
      gap={8}
      align="center"
      style={{ width: '100%' }}
      className="condition-query-bar"
    >
      <div style={{ flex: '1 1 240px', minWidth: 0, maxWidth: inputMaxWidth }}>
        <Input
          ref={inputRef}
          aria-label={ariaLabel}
          placeholder={placeholder}
          prefix={<SearchOutlined aria-hidden="true" />}
          value={value}
          onChange={handleChange}
          onClear={handleClear}
          onPressEnter={onSearch}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={handleCompositionEnd}
          onBlur={handleCompositionEnd}
          onFocus={() => {
            clearedDuringCompositionRef.current = false;
          }}
          allowClear={{
            clearIcon: (
              <>
                <span aria-hidden="true">✕</span>
                <span style={srOnly}>清空{ariaLabel}</span>
              </>
            ),
          }}
          style={{ width: '100%' }}
        />
      </div>
      <Button type="primary" icon={<SearchOutlined />} onClick={onSearch}>
        查询
      </Button>
      {extra}
      <Text type="secondary" role="status" aria-live="polite">
        {resultText}
      </Text>
    </Flex>
  );
}