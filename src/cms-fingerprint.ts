export interface CmsFingerprint {
  cms: string;          // 'Drupal' | 'WordPress' | 'Wix' | 'Squarespace' | 'Webflow' | 'Joomla' | 'Unknown'
  version: string | null;
  isDrupal7: boolean;
  signals: string[];    // which detectors fired, e.g. ['CHANGELOG.txt: Drupal 7.37', 'generator meta']
}

export function fingerprintCms(
  html: string,
  headers: Record<string, string>,
  changelogText?: string,
): CmsFingerprint {
  let cms = 'Unknown';
  let version: string | null = null;
  let isDrupal7 = false;
  const signals: string[] = [];

  // 1. CHANGELOG.txt (strongest for Drupal version)
  if (changelogText) {
    const firstLine = changelogText.split('\n').find((l) => l.trim().length > 0) ?? '';
    const match = firstLine.match(/^Drupal\s+(\d+)\.(\d+)/i);
    if (match) {
      cms = 'Drupal';
      version = `${match[1]}.${match[2]}`;
      isDrupal7 = parseInt(match[1], 10) === 7;
      signals.push(`CHANGELOG.txt: Drupal ${version}`);
    }
  }

  // 2. generator meta
  if (cms === 'Unknown') {
    // Try name-before-content order
    let generatorContent: string | null = null;
    const nameFirst = html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)["']/i);
    if (nameFirst) {
      generatorContent = nameFirst[1];
    } else {
      // Try content-before-name order
      const contentFirst = html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']generator["']/i);
      if (contentFirst) {
        generatorContent = contentFirst[1];
      }
    }

    if (generatorContent) {
      const drupalMatch = generatorContent.match(/Drupal\s*(\d+)?/i);
      const wordpressMatch = generatorContent.match(/WordPress\s*([\d.]+)?/i);
      const wixMatch = /Wix/i.test(generatorContent);
      const squarespaceMatch = /Squarespace/i.test(generatorContent);
      const webflowMatch = /Webflow/i.test(generatorContent);
      const joomlaMatch = /Joomla/i.test(generatorContent);

      if (drupalMatch) {
        cms = 'Drupal';
        if (drupalMatch[1]) {
          version = drupalMatch[1];
          isDrupal7 = parseInt(drupalMatch[1], 10) === 7;
        }
        signals.push('generator meta');
      } else if (wordpressMatch) {
        cms = 'WordPress';
        if (wordpressMatch[1]) {
          version = wordpressMatch[1];
        }
        signals.push('generator meta');
      } else if (wixMatch) {
        cms = 'Wix';
        signals.push('generator meta');
      } else if (squarespaceMatch) {
        cms = 'Squarespace';
        signals.push('generator meta');
      } else if (webflowMatch) {
        cms = 'Webflow';
        signals.push('generator meta');
      } else if (joomlaMatch) {
        cms = 'Joomla';
        signals.push('generator meta');
      }
    }
  }

  // 3. markup/path signals (only set cms if not already set)
  if (cms === 'Unknown') {
    if (html.includes('/sites/all/') || html.includes('/sites/default/files') || html.includes('misc/drupal.js') || html.includes('Drupal.settings')) {
      cms = 'Drupal';
      if (html.includes('/sites/all/')) signals.push('/sites/all/');
      else if (html.includes('/sites/default/files')) signals.push('/sites/default/files');
      else if (html.includes('misc/drupal.js')) signals.push('misc/drupal.js');
      else if (html.includes('Drupal.settings')) signals.push('Drupal.settings');
    } else if (html.includes('wp-content') || html.includes('wp-includes')) {
      cms = 'WordPress';
      if (html.includes('wp-content')) signals.push('wp-content');
      else signals.push('wp-includes');
    } else if (html.includes('static.wixstatic.com') || html.includes('X-Wix')) {
      cms = 'Wix';
      if (html.includes('static.wixstatic.com')) signals.push('static.wixstatic.com');
      else signals.push('X-Wix');
    } else if (html.includes('squarespace.com')) {
      cms = 'Squarespace';
      signals.push('squarespace.com');
    }
  }

  // 4. headers
  const lowerHeaders = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
  );

  if (cms === 'Unknown' || cms === 'Drupal') {
    if (lowerHeaders['x-generator']?.toLowerCase().includes('drupal')) {
      if (cms === 'Unknown') cms = 'Drupal';
      signals.push('header: x-generator');
    }
    if ('x-drupal-cache' in lowerHeaders) {
      if (cms === 'Unknown') cms = 'Drupal';
      signals.push('header: x-drupal-cache');
    }
    if ('x-drupal-dynamic-cache' in lowerHeaders) {
      if (cms === 'Unknown') cms = 'Drupal';
      signals.push('header: x-drupal-dynamic-cache');
    }
    if (lowerHeaders['x-powered-by']?.toLowerCase().includes('wordpress')) {
      if (cms === 'Unknown') cms = 'WordPress';
      signals.push('header: x-powered-by');
    }
  } else {
    // Still check headers even if cms already set (to collect all signals)
    if (lowerHeaders['x-generator']?.toLowerCase().includes('drupal')) {
      signals.push('header: x-generator');
    }
    if ('x-drupal-cache' in lowerHeaders) {
      signals.push('header: x-drupal-cache');
    }
    if ('x-drupal-dynamic-cache' in lowerHeaders) {
      signals.push('header: x-drupal-dynamic-cache');
    }
    if (lowerHeaders['x-powered-by']?.toLowerCase().includes('wordpress')) {
      signals.push('header: x-powered-by');
    }
  }

  // 5. If nothing matched
  if (cms === 'Unknown') {
    return { cms: 'Unknown', version: null, isDrupal7: false, signals: [] };
  }

  return { cms, version, isDrupal7, signals };
}
