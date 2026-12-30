"""Makes the web copies of the cover set: python3 scripts/covers.py <folder of portrait PNGs named by product address>. Needs Pillow.
Each cover becomes a 900 px and a 480 px WebP for pages, and a 480 px JPEG for the preview pictures people see when a link is shared."""
import sys
from PIL import Image
NAMES = {'ai-work-kit-virtual-assistants': 'ai-work-kit-va', 'application-tracker-lite': 'tracker-lite', 'career-readiness-self-check': 'self-check', 'customer-service-advocate-job-kit': 'csa-job-kit', 'professional-cv-kit': 'cv-kit', 'remote-work-playbook-2027-complete': 'rwp27-complete'}
for start, slug in NAMES.items():
    im = Image.open(f'{sys.argv[1]}/{start}.png').convert('RGB')
    assert abs(im.height / im.width - 1273 / 900) < .01, (start, im.size)
    out = f'public/images/products/{slug}-cover'
    im.resize((900, 1273), Image.LANCZOS).save(f'{out}-900.webp', quality=78, method=6)
    small = im.resize((480, 679), Image.LANCZOS)
    small.save(f'{out}-480.webp', quality=80, method=6)
    small.save(f'{out}-480.jpg', quality=88, optimize=True)
    print(slug, im.size)
