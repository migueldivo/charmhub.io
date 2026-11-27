type Option<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

export const SegmentedToggle = <T extends string>({
  label,
  options,
  value,
  onChange,
}: Props<T>) => (
  <div className="p-segmented-control is-dense">
    <div className="p-segmented-control__list" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="p-segmented-control__button u-no-margin--bottom"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

export default SegmentedToggle;
