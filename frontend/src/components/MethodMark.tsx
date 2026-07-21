import monogramDark from '../assets/method-monogram-dark.png';
import monogramLight from '../assets/method-monogram-light.png';

interface MethodMarkProps {
  inverse?: boolean;
  compact?: boolean;
}

export function MethodMark({ inverse = false, compact = false }: MethodMarkProps) {
  return (
    <div className={`method-mark${compact ? ' method-mark--compact' : ''}`} aria-label="Method">
      <img src={inverse ? monogramDark : monogramLight} alt="" aria-hidden="true" />
      <div className="method-mark__text">
        <span>METHOD</span>
        {!compact && <small>STAFF ATTENDANCE</small>}
      </div>
    </div>
  );
}

