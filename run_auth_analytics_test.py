import requests, time, json

def main():
    base = 'http://localhost:5000'
    email = f'copilot.test+{int(time.time())}@example.com'
    password = 'Passw0rd!'
    print('TEST EMAIL', email)

    try:
        r = requests.post(f'{base}/api/auth/register', json={'email': email, 'password': password, 'fullName': 'Test User'}, timeout=5)
        print('REGISTER', r.status_code, r.text)
    except Exception as e:
        print('REGISTER EX', e)

    try:
        r2 = requests.post(f'{base}/api/auth/login', json={'email': email, 'password': password}, timeout=5)
        print('LOGIN', r2.status_code, r2.text)
    except Exception as e:
        print('LOGIN EX', e)
        return

    token = None
    try:
        token = r2.json().get('token')
    except Exception:
        pass
    print('TOKEN', token)

    if not token:
        print('No token obtained; aborting analytics test')
        return

    try:
        r3 = requests.get(f'{base}/api/analytics/parent?range=monthly', headers={'Authorization': f'Bearer {token}'}, timeout=5)
        print('ANALYTICS', r3.status_code, r3.text)
    except Exception as e:
        print('ANALYTICS EX', e)

if __name__ == '__main__':
    main()
