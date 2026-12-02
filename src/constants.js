/* Re-export centralized config values for backward compatibility */
import { SITE_CONFIG, buildWhatsappUrl, TIN_COLOR_OPTIONS } from './config/siteConfig';

export const WHATSAPP_NUMBER = SITE_CONFIG.contact.whatsappNumber;
export const DEFAULT_MESSAGE = SITE_CONFIG.whatsappDefaultMessage;
export const buildWhatsappLink = buildWhatsappUrl;
export { TIN_COLOR_OPTIONS };
