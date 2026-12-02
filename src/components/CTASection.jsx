import { Link } from 'react-router-dom';
import { buildWhatsappUrl } from '../config/siteConfig';
import { useSiteSettings } from '../hooks/useSiteSettings';

export const WhatsAppIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.498 14.382c-.301-.15-1.767-.867-2.04-.966-.273-.101-.473-.15-.673.15-.197.295-.771 1.06-.948 1.197-.148.13-.301.1-.405.1-.099 0-.346-.123-.598-.224-1.013-.4-2.026-1.225-2.806-2.245-.21-.273-.42-.546-.084-1.07.146-.225.346-.4.5-.5.15-.1.2-.15.05-.4-.15-.25-.546-1.32-.748-1.79-.198-.47-.398-.4-.547-.4-.148-.025-.346-.025-.546-.025-.2 0-.52.075-.795.375-.273.298-1.045 1.02-1.045 2.488s1.07 2.892 1.22 3.093c.149.198 2.07 3.169 5.06 4.32 2.554.997 3.07.85 3.62.795.546-.05 1.768-.722 2.018-1.42.25-.698.25-1.296.174-1.42-.075-.123-.273-.198-.573-.347" />
    <path d="M12.012 2C6.486 2 2 6.486 2 12.012c0 1.97.56 3.81 1.527 5.378L2 22l4.713-1.49a9.94 9.94 0 0 0 5.299 1.502c5.526 0 10.012-4.486 10.012-10.012C22.024 6.486 17.538 2 12.012 2zm0 18.024c-1.65 0-3.193-.444-4.531-1.222l-.323-.193-3.36 1.061 1.075-3.275-.213-.337A8.012 8.012 0 1 1 20.024 12.012c0 4.43-3.582 8.012-8.012 8.012z" />
  </svg>
);

export default function CTASection({
  heading,
  description,
  whatsappLabel = 'Chat on WhatsApp',
  whatsappMessage,
  secondaryLabel = 'View Full Catalog',
  secondaryTo = '/products',
  onWhatsappClick,
}) {
  const settings = useSiteSettings();
  const msg = whatsappMessage || settings.whatsappDefaultMessage;

  return (
    <div className="container">
      <div className="cta-band reveal in">
        <div>
          <h2>{heading}</h2>
          <p>{description}</p>
        </div>
        <div className="btn-actions">
          <a
            href={buildWhatsappUrl(msg)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp"
            aria-label={`${whatsappLabel} (opens WhatsApp with a draft message)`}
            onClick={onWhatsappClick}
          >
            <WhatsAppIcon />
            {whatsappLabel}
          </a>
          {secondaryLabel && secondaryTo && (
            <Link
              to={secondaryTo}
              className="btn btn-ghost"
              style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
            >
              {secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
