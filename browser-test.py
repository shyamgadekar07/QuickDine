"""Optional local browser suite. Requires Playwright Python and Chromium."""
import os, subprocess, tempfile, time, shutil, urllib.request, socket
from playwright.sync_api import sync_playwright
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=str(sock.getsockname()[1])
    url='http://127.0.0.1:'+port
    proc=subprocess.Popen(['node','server.mjs'],cwd='server',env=dict(os.environ,PORT=port,NODE_ENV='test',QD_DATA=os.path.join(folder,'store.json'),JSON_SECRET='',CLOUDINARY_URL='',MONGODB_URI=''))
    try:
        for _ in range(150):
            if proc.poll() is not None: raise RuntimeError('server exited')
            try:
                urllib.request.urlopen(url+'/api/health',timeout=1).close()
                break
            except OSError: time.sleep(.1)
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        for width in [1280,390]:
            page=browser.new_page(viewport={'width':width,'height':850})
            page.set_default_timeout(6000)
            errors=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.on('dialog',lambda d:d.accept())
            def click(label): page.get_by_role('button',name=label,exact=True).click()
            def fits():
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),page.url
            def login(role):
                page.goto(url)
                click('Sign in')
                page.locator('[name=email]').fill(role+'@example.com')
                page.locator('[name=password]').fill('QuickDine!26')
                page.locator('dialog button:not([type])').first.click()
                page.get_by_text('Sign out').wait_for()
            login('user')
            page.get_by_label('Search',exact=True).fill('French')
            click("Save L'Essence")
            click('Saved (1)')
            fits()
            page.locator('article a').first.click()
            click('18:00 · 20')
            fits()
            click('Confirm reservation · 18:00')
            page.locator('.ticket').wait_for()
            ref=page.locator('.ticket h2').inner_text()
            click('View my bookings')
            click('Reschedule')
            page.get_by_label('Party size').fill('3')
            click('19:00 · 20')
            fits()
            click('Save changes')
            page.get_by_text('19:00 IST · 3 guests',exact=False).first.wait_for()
            page.get_by_label('Find reservation').fill(ref)
            fits()
            click('Sign out'); page.get_by_role('button',name='Sign in',exact=True).wait_for()
            login('owner')
            page.get_by_text(ref).wait_for()
            fits()
            click('Sign out'); page.get_by_role('button',name='Sign in',exact=True).wait_for()
            login('admin')
            click('Pending only (0)')
            page.get_by_text(ref).wait_for()
            fits()
            click('Sign out'); page.get_by_role('button',name='Sign in',exact=True).wait_for()
            login('user')
            click('My bookings')
            click('Cancel')
            page.locator('.line').filter(has_text=ref).locator('.cancelled').wait_for()
            assert not errors,errors
            print('PASS',width,'search, saves, booking, change, owner, admin, cancellation and width checks')
            page.close()
        browser.close()
    finally:
        proc.terminate()
        proc.wait()
