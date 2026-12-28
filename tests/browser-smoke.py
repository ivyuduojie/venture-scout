from playwright.sync_api import sync_playwright, expect
import os
from pathlib import Path

BASE = os.environ.get("VENTURE_SCOUT_BASE_URL", "http://127.0.0.1:3035")
SCREENSHOTS = Path("docs/screenshots")
SCREENSHOTS.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':1050},device_scale_factor=1)
    api=[]; errors=[]
    page.on('request',lambda r:api.append(r.url) if '/api/' in r.url else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(BASE)
    expect(page.get_by_text('Fictional, offline demo')).to_be_visible()
    expect(page.get_by_role('region', name='Lens readout').get_by_text('62/100',exact=False)).to_be_visible()
    page.screenshot(path='docs/screenshots/demo-intake.png')
    page.get_by_label('Name',exact=True).fill('Changed company')
    expect(page.get_by_text('Assessment unavailable:',exact=False)).to_be_visible()
    expect(page.get_by_role('region', name='Lens readout').get_by_text('62/100',exact=False)).to_have_count(0)
    page.get_by_role('button',name='Decision & handoff').click()
    expect(page.get_by_role('button',name='Record decision')).to_be_disabled()
    page.get_by_role('button',name='Demo',exact=True).click()
    page.get_by_role('button',name='Use-case fit').click()
    expect(page.get_by_text('Suggested screening disposition')).to_be_visible()
    expect(page.get_by_role('heading',name='Hold',exact=True)).to_be_visible()
    page.get_by_role('button',name='Evidence & gaps').click()
    expect(page.get_by_role('heading',name='Evidence ledger')).to_be_visible()
    page.screenshot(path='docs/screenshots/evidence-ledger.png')
    page.get_by_role('button',name='Decision & handoff').click()
    expect(page.get_by_role('radio',name='Advance Eligible',exact=False)).to_be_disabled()
    page.locator('label').filter(has_text='Hold · more diligence').click()
    page.get_by_label('Rationale',exact=True).fill('Synthetic test: more evidence needed.')
    page.get_by_label('Decision owner').fill('Demo reviewer')
    page.get_by_role('button',name='Record decision').click()
    expect(page.get_by_role('heading',name='Decision recorded')).to_be_visible()
    page.get_by_role('combobox',name='Demo scenario').select_option('advance')
    page.get_by_role('button',name='Decision & handoff').click()
    expect(page.get_by_role('heading',name='Advance',exact=True)).to_be_visible()
    page.locator('label').filter(has_text='Eligible for formal review simulation').click()
    page.get_by_label('Rationale',exact=True).fill('Synthetic test: ready for simulated review.')
    page.get_by_label('Decision owner').fill('Demo reviewer')
    page.get_by_role('button',name='Record decision').click()
    expect(page.get_by_role('heading',name='Decision recorded')).to_be_visible()
    page.get_by_role('button',name='Simulate handoff').click()
    expect(page.get_by_text('Simulated review handoff')).to_be_visible()
    expect(page.get_by_text('No messages are sent',exact=False)).to_be_visible()
    page.screenshot(path='docs/screenshots/decision-handoff.png')
    with page.expect_download() as info:
        page.get_by_role('button',name='Evidence pack (JSON)').click()
    assert info.value.suggested_filename=='venture-scout-assessment.json'
    page.get_by_role('combobox',name='Demo scenario').select_option('stop')
    page.get_by_role('button',name='Use-case fit').click()
    expect(page.get_by_role('heading',name='Stop',exact=True)).to_be_visible()
    page.get_by_role('link',name='Case study').click()
    expect(page.get_by_role('heading',name='Venture Scout: evidence-informed startup screening')).to_be_visible()
    page.screenshot(path='docs/screenshots/case-study.png')
    # Verify that an unauthenticated request cannot use either live endpoint.
    assert page.request.post(BASE + '/api/assess',data={}).status==503
    assert page.request.post(BASE + '/api/sources',data={}).status==503
    assert not api, api
    assert not errors, errors
    mobile=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    mobile.goto(BASE)
    expect(mobile.get_by_text('Fictional, offline demo')).to_be_visible()
    assert mobile.evaluate('document.documentElement.scrollWidth <= 391 && window.innerWidth <= 391'), 'Mobile page overflows'
    mobile.screenshot(path='docs/screenshots/mobile.png')
    print('PASS: stale assessment blocked, Hold decision, Advance simulated handoff, export, Stop case, case study, locked API endpoints, offline demo, mobile layout; no page errors.')
    browser.close()
