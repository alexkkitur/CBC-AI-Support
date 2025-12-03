import requests, time, json, io

BASE = 'http://localhost:5000'

def run():
    email = f'copilot.test+{int(time.time())}@example.com'
    password = 'Passw0rd!'
    print('REGISTER', email)
    try:
        r = requests.post(f'{BASE}/api/auth/register', json={'email': email, 'password': password, 'fullName':'E2E Test'}, timeout=10)
        print('REGISTER', r.status_code, r.text)
    except Exception as e:
        print('REGISTER EX', e)

    try:
        r2 = requests.post(f'{BASE}/api/auth/login', json={'email': email, 'password': password}, timeout=10)
        print('LOGIN', r2.status_code, r2.text)
    except Exception as e:
        print('LOGIN EX', e)
        return

    token = None
    try:
        token = r2.json().get('token')
    except Exception:
        pass

    if not token:
        print('No token, abort')
        return

    headers = {'Authorization': f'Bearer {token}'}

    # Download PDF
    try:
        r3 = requests.get(f'{BASE}/api/analytics/report/download/{email}?format=pdf', headers=headers, timeout=15)
        print('DOWNLOAD PDF', r3.status_code, r3.headers.get('Content-Type'))
        if r3.status_code == 200:
            open('test-report.pdf', 'wb').write(r3.content)
            print('Saved test-report.pdf')
    except Exception as e:
        print('DOWNLOAD EX', e)

    # Send email
    try:
        r4 = requests.post(f'{BASE}/api/analytics/report/email', headers={**headers, 'Content-Type': 'application/json'}, json={'range':'monthly','to':email}, timeout=15)
        print('EMAIL', r4.status_code, r4.text)
    except Exception as e:
        print('EMAIL EX', e)

if __name__ == '__main__':
    run()
