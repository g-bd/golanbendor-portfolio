// Small section label. The copy still carries chapter numbers ("01 — …"); they are not shown.
export function Label({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    const text = typeof children === 'string' ? children.replace(/^\d+\s*—\s*/, '') : children;
    return <p className={`eyebrow chapter-label plain ${className}`.trim()}>{text}</p>;
}

export default Label;
