import os
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS

app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app)

DEST = (0, 0)

# -----------------------------------------
# Generate Manhattan Path
# -----------------------------------------
def generate_path(start, dest):
    x, y = start
    dx, dy = dest
    path = [(x, y)]

    cx, cy = x, y

    # move in x direction
    while cx != dx:
        cx += 1 if dx > cx else -1
        path.append((cx, cy))

    # move in y direction
    while cy != dy:
        cy += 1 if dy > cy else -1
        path.append((cx, cy))

    return path


# -----------------------------------------
# Check collision with existing robots
# -----------------------------------------
def has_collision(path, launch_time, reservations):

    for step, pos in enumerate(path):

        t = launch_time + step

        # same cell collision
        if (t, pos) in reservations:
            return True

        # swap collision
        prev_pos = path[step - 1] if step > 0 else pos
        if (t - 1, pos) in reservations and (t, prev_pos) in reservations:
            return True

    return False


# -----------------------------------------
# Reserve path cells in time
# -----------------------------------------
def reserve_path(path, launch_time, reservations):

    for step, pos in enumerate(path):
        t = launch_time + step
        reservations[(t, pos)] = True


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/calculate', methods=['POST'])
def calculate():

    data = request.json
    robots = data.get('robots', [])
    dest = (data.get('destination', {}).get('x', 0),
            data.get('destination', {}).get('y', 0))

    # compute Manhattan distance
    for r in robots:
        r['dist'] = abs(r['x'] - dest[0]) + abs(r['y'] - dest[1])

    # schedule far robots first
    robots.sort(key=lambda x: x['dist'], reverse=True)

    reservations = {}   # (time, position)
    results = []

    next_dest_free = 0

    for r in robots:

        start = (r['x'], r['y'])

        path = generate_path(start, dest)

        launch_time = 0

        while True:

            arrival_time = launch_time + len(path) - 1

            # destination congestion check
            if arrival_time < next_dest_free:
                launch_time += 1
                continue

            # collision check
            if has_collision(path, launch_time, reservations):
                launch_time += 1
                continue

            break

        arrival_time = launch_time + len(path) - 1

        # reserve cells
        reserve_path(path, launch_time, reservations)

        # reserve destination unloading time
        reservations[(arrival_time + 1, dest)] = True

        next_dest_free = arrival_time + 1

        results.append({
            "id": r['id'],
            "launchTime": launch_time,
            "arrivalTime": arrival_time,
            "path": [{"x": p[0], "y": p[1]} for p in path],
            "startX": r['x'],
            "startY": r['y']
        })

    return jsonify(results)


if __name__ == '__main__':
    app.run(debug=True, port=5000)