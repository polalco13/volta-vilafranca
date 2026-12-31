# The street frame of src/passeig/frame.js: s metres up the street from the middle of the Gran Via fountain, t metres to the right of its axis.
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
WORK = os.path.join(os.environ.get('SURVEY', os.path.join(ROOT, 'work/gracia')), '')  # photographs, solved cameras, renders: not in git
F = dict(o=[-144., -271.], u=[-.67983528, -.73336484], r=[.73336484, -.67983528])
KX, KZ = 83641, 111061
def xz(lat, lon): return ((lon - 2.17) * KX, -(lat - 41.387) * KZ)
def latlon(x, z): return (41.387 - z / KZ, 2.17 + x / KX)
def st(x, z): return ((x - F['o'][0]) * F['u'][0] + (z - F['o'][1]) * F['u'][1], (x - F['o'][0]) * F['r'][0] + (z - F['o'][1]) * F['r'][1])
def world(s, t): return (F['o'][0] + s * F['u'][0] + t * F['r'][0], F['o'][1] + s * F['u'][1] + t * F['r'][1])
