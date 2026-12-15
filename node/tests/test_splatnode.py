import errno
import http.client
import io
import json
import os
import re
import shutil
import signal
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import zipfile
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import splatnode

splatnode.Handler.log_message = lambda *args: None
splatnode.log = lambda message: None  # the failures the tests make happen are logged on purpose
TRAINER = os.path.join(os.path.dirname(__file__), "fake_trainer.py")


def training_zip(
    names=("sparse/0/cameras.bin", "sparse/0/images.bin", "sparse/0/points3D.bin", "images/a.jpg"), resume=None
):
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as z:
        for name in names:
            z.writestr(name, b"x")
        if resume is not None:
            z.writestr("resume.ply", resume)
    return data.getvalue()


def kill_listed(pid_file):
    """Kills the process whose pid the file holds, if it still runs."""
    try:
        with open(pid_file) as f:
            os.kill(int(f.read()), signal.SIGKILL)
    except (OSError, ValueError):
        pass


def fixture(name):
    with open(os.path.join(os.path.dirname(__file__), name), "rb") as f:
        return f.read()


def make_ply(properties, rows, comment="comment made by a test", kinds=None, vertices=None):
    """A binary little-endian .ply of float properties (or kinds[name]), one row of values per vertex."""
    kinds = kinds or {}
    codes = {"float": "f", "uchar": "B", "double": "d"}
    head = ["ply", "format binary_little_endian 1.0", comment, f"element vertex {len(rows) if vertices is None else vertices}"]
    head += [f"property {kinds.get(name, 'float')} {name}" for name in properties] + ["end_header", ""]
    record = struct.Struct("<" + "".join(codes[kinds.get(name, "float")] for name in properties))
    return "\n".join(head).encode() + b"".join(record.pack(*row) for row in rows)


def splat_properties(degree=3, normals=False):
    rest = 3 * ((degree + 1) ** 2 - 1)
    return ["x", "y", "z", *(["nx", "ny", "nz"] if normals else []), "f_dc_0", "f_dc_1", "f_dc_2",
            *(f"f_rest_{i}" for i in range(rest)), "opacity", "scale_0", "scale_1", "scale_2",
            "rot_0", "rot_1", "rot_2", "rot_3"]


def read_ply(data):
    """{name: [values]} and the header's lines, of a float-only .ply."""
    end = data.index(b"end_header\n") + len(b"end_header\n")
    lines = data[:end].decode().split("\n")
    names = [line.split()[2] for line in lines if line.startswith("property ")]
    count = int(next(line for line in lines if line.startswith("element vertex")).split()[2])
    values = struct.unpack(f"<{count * len(names)}f", data[end:end + 4 * count * len(names)])
    return {name: list(values[i::len(names)]) for i, name in enumerate(names)}, lines


class NodeTestCase(unittest.TestCase):
    token = "secret"

    def setUp(self):
        self.data = tempfile.mkdtemp(prefix="splatnode-test-")
        self.addCleanup(shutil.rmtree, self.data, ignore_errors=True)
        self.addCleanup(os.environ.pop, "FAKE_TRAINER", None)
        self.start()

    def start(self):
        self.server = splatnode.make_server("127.0.0.1", 0, self.data, TRAINER, self.token)
        self.port = self.server.server_address[1]
        # Short deadlines, so the tests that make a trainer misbehave don't wait for the real ones
        self.server.node.grace = 1
        self.server.node.stall_seconds = 60
        self.worker_deaths = []
        self.server.node.on_worker_death = lambda: self.worker_deaths.append(True)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.stop)

    def stop(self):
        self.server.node.stop()
        self.server.shutdown()
        self.server.server_close()
        self.server.node.worker.join(10)

    def request(self, method, path, body=None, token="secret"):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=30)
        headers = {"Authorization": "Bearer " + token} if token else {}
        try:
            conn.request(method, path, body=body, headers=headers)
            response = conn.getresponse()
            data = response.read()
        finally:
            conn.close()  # as SplatMe's requests do: an idle connection holds one of the node's threads
        if response.getheader("Content-Type") == "application/json" and data:
            data = json.loads(data)
        return response, data

    def create(self, query="steps=20", body=None):
        response, job = self.request("POST", "/jobs?" + query, body=body or training_zip())
        self.assertEqual(response.status, 201, job)
        return job

    def wait(self, job_id, states=splatnode.FINISHED):
        for _ in range(200):
            job = self.request("GET", "/jobs/" + job_id)[1]
            if job["state"] in states:
                return job
            time.sleep(0.05)
        self.fail("The job stayed {}".format(job["state"]))

    def wait_for_a_step(self, job_id):
        """Until the trainer has printed a step: a misbehaving stand-in has then set itself up (SIGTERM ignored)."""
        for _ in range(200):
            if self.request("GET", "/jobs/" + job_id)[1]["step"]:
                return
            time.sleep(0.05)
        self.fail("The trainer printed no step")

    def wait_gone(self, job_id):
        """Until the job's folder is gone (deleted by the worker, outside the lock)."""
        for _ in range(100):
            if not os.path.exists(os.path.join(self.data, "jobs", job_id)):
                return
            time.sleep(0.05)
        self.fail("The job's folder is still there")

    def files(self, job_id):
        return sorted(os.listdir(os.path.join(self.data, "jobs", job_id)))


class TestSplatNode(NodeTestCase):
    def test_a_job_trains_and_its_result_downloads(self):
        job = self.create("steps=40&max_gaussians=1000")
        self.assertEqual(job["state"], "queued")
        job = self.wait(job["id"])
        self.assertEqual((job["state"], job["progress"], job["step"]), ("completed", 100, 40))
        response, data = self.request("GET", "/jobs/{}/result".format(job["id"]))
        self.assertEqual(response.status, 200)
        self.assertEqual(job["size"], len(data))
        self.assertIn(b"--num-iters 40 --max-gaussians 1000", data)

    def test_only_the_result_and_the_log_are_kept(self):
        job = self.wait(self.create()["id"])
        self.assertEqual(self.files(job["id"]), ["job.json", "log.txt", "model.ply"])

    def test_the_trainer_is_given_the_dataset_unpacked_by_the_node_and_its_zip_is_gone(self):
        # The stand-in trainer refuses a zip, and a folder whose zip is still there
        job = self.wait(self.create()["id"])
        self.assertEqual(job["state"], "completed", job["error"])
        log = self.request("GET", "/jobs/{}/log".format(job["id"]))[1].decode()
        self.assertIn("[splat node] Unpacking the dataset: 4 files", log)
        self.assertIn("[splat node] Unpacked in", log)

    def test_a_zip_with_zip64_offsets_under_4_gib_trains(self):
        # WebODM's export (zipstream-ng) gives every entry past 2 GiB a ZIP64 offset; OpenSplat's own reader refuses
        # such a zip under about 4.29 GB. A lower limit while writing gives a small zip of the same shape.
        with mock.patch.object(zipfile, "ZIP64_LIMIT", 100):
            body = training_zip(splatnode.REQUIRED_FILES + tuple(f"images/{i}.jpg" for i in range(40)))
        with zipfile.ZipFile(io.BytesIO(body)) as z:
            self.assertTrue(any(info.extra[:2] == b"\x01\x00" for info in z.infolist()))  # a ZIP64 extra field
        job = self.wait(self.create(body=body)["id"])
        self.assertEqual(job["state"], "completed", job["error"])

    def test_a_job_continues_the_model_its_zip_holds(self):
        first = self.wait(self.create("steps=20")["id"])
        model = self.request("GET", "/jobs/{}/result".format(first["id"]))[1]
        job = self.create("steps=50", body=training_zip(resume=model))
        self.assertTrue(job["resume"])
        job = self.wait(job["id"])
        self.assertEqual((job["state"], job["step"]), ("completed", 50))
        log = self.request("GET", "/jobs/{}/log".format(job["id"]))[1].decode()
        self.assertIn("Step 30:", log)
        self.assertNotIn("Step 20:", log)
        data = self.request("GET", "/jobs/{}/result".format(job["id"]))[1]
        self.assertIn(b"at iteration 50", data)
        self.assertEqual(self.files(job["id"]), ["job.json", "log.txt", "model.ply"])

    def test_a_model_to_continue_from_that_is_not_a_ply_is_refused_and_leaves_nothing(self):
        response, data = self.request("POST", "/jobs?steps=50", body=training_zip(resume=b"RAD something"))
        self.assertEqual(response.status, 400)
        self.assertIn("not a .ply file", data["error"])
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_the_log_is_read_from_an_offset(self):
        job = self.wait(self.create()["id"])
        response, log = self.request("GET", "/jobs/{}/log".format(job["id"]))
        self.assertIn(b"Step 20: 0.2 [100%]", log)
        offset = response.getheader("X-Log-Offset")
        self.assertEqual(int(offset), len(log))
        self.assertEqual(self.request("GET", "/jobs/{}/log?offset={}".format(job["id"], offset))[1], b"")
        self.assertTrue(log.endswith(self.request("GET", "/jobs/{}/log?offset=10".format(job["id"]))[1]))

    def test_a_failed_job_says_what_the_trainer_said(self):
        os.environ["FAKE_TRAINER"] = "fail"
        job = self.wait(self.create()["id"])
        self.assertEqual(job["state"], "failed")
        self.assertEqual(job["error"], "The trainer ended with code 1: No cameras see any sparse points")
        self.assertEqual(self.files(job["id"]), ["job.json", "log.txt"])
        self.assertEqual(self.request("GET", "/jobs/{}/result".format(job["id"]))[0].status, 409)

    def test_running_out_of_gpu_memory_is_named(self):
        os.environ["FAKE_TRAINER"] = "oom"
        job = self.wait(self.create()["id"])
        self.assertIn("ran out of memory", job["error"])

    def test_jobs_train_one_at_a_time_and_a_queued_job_can_be_canceled(self):
        os.environ["FAKE_TRAINER"] = "slow"
        first, second, third = self.create(), self.create(), self.create()
        self.wait(first["id"], ("running",))
        self.assertEqual(self.request("GET", "/jobs/" + second["id"])[1]["position"], 1)
        self.assertEqual(self.request("GET", "/jobs/" + third["id"])[1]["position"], 2)
        info = self.request("GET", "/info")[1]
        self.assertEqual((info["running"], info["queued"]), (first["id"], 2))
        self.assertEqual(self.request("POST", "/jobs/{}/cancel".format(second["id"]))[1]["state"], "canceled")
        self.assertEqual(self.request("GET", "/jobs/" + third["id"])[1]["position"], 1)

    def test_a_running_job_is_canceled_and_the_next_one_starts(self):
        os.environ["FAKE_TRAINER"] = "slow"
        first, second = self.create(), self.create()
        self.wait(first["id"], ("running",))
        self.request("POST", "/jobs/{}/cancel".format(first["id"]))
        self.assertEqual(self.wait(first["id"])["state"], "canceled")
        self.assertEqual(self.files(first["id"]), ["job.json", "log.txt"])
        self.wait(second["id"], ("running",))

    def test_deleting_a_running_job_stops_it_and_removes_its_files(self):
        os.environ["FAKE_TRAINER"] = "slow"
        job = self.create()
        self.wait(job["id"], ("running",))
        self.assertEqual(self.request("DELETE", "/jobs/" + job["id"])[0].status, 200)
        self.assertEqual(self.request("GET", "/jobs/" + job["id"])[0].status, 404)
        self.wait_gone(job["id"])

    def test_a_restart_keeps_finished_jobs_requeues_waiting_ones_and_fails_the_running_one(self):
        done = self.wait(self.create()["id"])
        os.environ["FAKE_TRAINER"] = "slow"
        running, queued = self.create(), self.create()
        self.wait(running["id"], ("running",))
        # As after a crash: the job on disk still says it is running
        self.server.node.save(dict(self.server.node.jobs[running["id"]]))
        self.stop()
        with open(os.path.join(self.data, "jobs", running["id"], "job.json")) as f:
            saved = json.load(f)
        saved.update(state="running", error=None)
        with open(os.path.join(self.data, "jobs", running["id"], "job.json"), "w") as f:
            json.dump(saved, f)
        os.environ.pop("FAKE_TRAINER")
        self.start()
        self.assertEqual(self.request("GET", "/jobs/" + done["id"])[1]["state"], "completed")
        self.assertEqual(self.request("GET", "/jobs/{}/result".format(done["id"]))[0].status, 200)
        failed = self.request("GET", "/jobs/" + running["id"])[1]
        self.assertEqual((failed["state"], failed["error"]),
                         ("failed", "The splat node restarted while this job was training"))
        self.assertEqual(self.wait(queued["id"])["state"], "completed")

    def test_a_finished_job_is_deleted_after_the_keep_time(self):
        job = self.wait(self.create()["id"])
        node = self.server.node
        with node.lock:
            node.jobs[job["id"]]["finished"] -= node.keep_seconds + 1
            node.expire()
        self.assertEqual(self.request("GET", "/jobs/" + job["id"])[0].status, 404)
        self.assertFalse(os.path.exists(os.path.join(self.data, "jobs", job["id"])))

    def test_finished_jobs_are_also_deleted_while_jobs_keep_coming(self):
        old = self.wait(self.create()["id"])
        node = self.server.node
        os.environ["FAKE_TRAINER"] = "slow"
        busy = self.create()
        self.wait(busy["id"], ("running",))
        with node.lock:
            node.jobs[old["id"]]["finished"] -= node.keep_seconds + 1
        # The worker goes from one job to the next without waiting for an empty queue
        following = self.create()
        os.environ.pop("FAKE_TRAINER")
        self.request("POST", "/jobs/{}/cancel".format(busy["id"]))
        self.wait(following["id"])
        self.assertEqual(self.request("GET", "/jobs/" + old["id"])[0].status, 404)

    def test_a_request_without_the_token_is_refused(self):
        for token in ("", "wrong"):
            self.assertEqual(self.request("GET", "/info", token=token)[0].status, 401)
            self.assertEqual(self.request("POST", "/jobs", body=training_zip(), token=token)[0].status, 401)
        self.assertEqual(self.request("GET", "/health", token="")[0].status, 200)
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_info_names_the_trainer_and_the_options(self):
        info = self.request("GET", "/info")[1]
        self.assertIsNone(info["variant"])  # the standard image; the legacy one says "legacy"
        self.assertEqual(info["trainer"], "OpenSplat 9.9.9")
        self.assertEqual(info["options"]["steps"], {"min": 1, "max": 200000, "default": 7000})
        self.assertEqual(info["trainer_kind"], "opensplat")
        self.assertEqual(info["supports"], {"masks": True, "continue": True, "gpu": True})

    def test_a_gpu_the_image_has_no_code_for_is_named_however_long_the_stack_trace_after_it(self):
        os.environ["FAKE_TRAINER"] = "nokernel"
        job = self.wait(self.create("steps=40")["id"])
        self.assertEqual(job["state"], "failed")
        self.assertIn("splatnode.sh upgrade", job["error"])

    def test_a_driver_too_old_for_the_image_is_named_however_long_the_stack_trace_after_it(self):
        os.environ["FAKE_TRAINER"] = "nodriver"
        job = self.wait(self.create("steps=40")["id"])
        self.assertEqual(job["state"], "failed")
        self.assertIn("driver is too old", job["error"])
        self.assertNotIn("frame #", job["error"])

    def test_the_legacy_node_says_so_in_its_trainers_name(self):
        variant = splatnode.VARIANT
        self.addCleanup(setattr, splatnode, "VARIANT", variant)
        splatnode.VARIANT = "legacy"
        info = self.request("GET", "/info")[1]
        self.assertEqual((info["variant"], info["trainer"]), ("legacy", "OpenSplat 9.9.9 (legacy GPUs)"))

    def test_a_completed_job_says_the_steps_its_model_was_trained_to(self):
        job = self.wait(self.create("steps=40")["id"])
        self.assertEqual((job["state"], job["trained_steps"]), ("completed", 40))

    def test_an_unknown_trainer_kind_stops_the_node_at_start_and_names_the_kinds(self):
        said = []
        with mock.patch.dict(os.environ, {"SPLATNODE_TRAINER_KIND": "brush", "SPLATNODE_DATA": self.data}), \
                mock.patch.object(splatnode, "log", said.append), mock.patch.object(splatnode, "make_server") as made, \
                self.assertRaises(SystemExit) as stopped:
            splatnode.main()
        self.assertEqual(stopped.exception.code, 2)
        made.assert_not_called()
        self.assertEqual(said, ["SPLATNODE_TRAINER_KIND='brush' is not a trainer this node has (lichtfeld, opensplat)"])

    def test_info_asks_the_trainer_its_version_once_and_answers_while_the_jobs_are_locked(self):
        node = self.server.node
        self.request("GET", "/info")
        node.trainer = "/nonexistent"  # asked again, it would now say nothing
        with node.lock:
            # A job's lock held elsewhere (saving a job, a poll) does not keep the GPU's and trainer's part waiting
            self.assertEqual(node.trainer_version(), "OpenSplat 9.9.9")
        self.assertEqual(self.request("GET", "/info")[1]["trainer"], "OpenSplat 9.9.9")

    def test_a_dataset_that_is_not_a_training_zip_is_refused_and_leaves_nothing(self):
        for body, message in (
            (b"not a zip", "not a zip file"),
            (training_zip(("images/a.jpg",)), "no sparse/0/cameras.bin"),
            (training_zip(splatnode.REQUIRED_FILES), "no images"),
            (training_zip(splatnode.REQUIRED_FILES + ("images/a.jpg", "../evil")), "unsafe file name"),
        ):
            response, data = self.request("POST", "/jobs", body=body)
            self.assertEqual(response.status, 400)
            self.assertIn(message, data["error"])
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_an_option_that_is_unknown_or_out_of_range_is_refused(self):
        for query in ("steps=0", "steps=many", "sh_degree=4", "center=1"):
            response = self.request("POST", "/jobs?" + query, body=training_zip())[0]
            self.assertEqual(response.status, 400, query)
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_grow_until_reaches_the_trainer_only_when_given(self):
        job = self.wait(self.create("steps=5000&densify_until=2000")["id"])
        data = self.request("GET", "/jobs/{}/result".format(job["id"]))[1]
        self.assertIn(b"--num-iters 5000 --densify-until 2000", data)
        job = self.wait(self.create("steps=5000")["id"])
        data = self.request("GET", "/jobs/{}/result".format(job["id"]))[1]
        self.assertNotIn(b"--densify-until", data)

    def test_grow_until_that_leaves_fewer_than_3000_steps_after_it_is_refused(self):
        for query in ("steps=50000&densify_until=999", "densify_until=4001", "steps=3999&densify_until=1000",
                      "steps=5000&densify_until=2001"):
            response, answer = self.request("POST", "/jobs?" + query, body=training_zip())
            self.assertEqual(response.status, 400, query)
        self.assertIn("at most 2000", answer["error"])
        response, answer = self.request("POST", "/jobs?steps=3999&densify_until=1000", body=training_zip())
        self.assertIn("needs steps of 4000 or more", answer["error"])
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])
        self.assertEqual(self.create("densify_until=4000")["options"], {"steps": 7000, "densify_until": 4000})

    def test_a_job_keeps_the_clients_ref_and_is_found_by_it(self):
        job = self.create("steps=20&ref=run-1_a")
        self.create("steps=20&ref=other")
        self.assertEqual(job["ref"], "run-1_a")
        found = self.request("GET", "/jobs?ref=run-1_a")[1]
        self.assertEqual([j["id"] for j in found], [job["id"]])
        self.assertEqual(len(self.request("GET", "/jobs")[1]), 2)
        self.assertEqual(self.request("GET", "/jobs?ref=nothing")[1], [])

    def test_a_ref_that_is_not_a_short_name_is_refused(self):
        for ref in ("a%20b", "x" * 65, "..%2Fx"):
            response = self.request("POST", "/jobs?ref=" + ref, body=training_zip())[0]
            self.assertEqual(response.status, 400, ref)
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_an_unknown_job_or_path_is_not_found(self):
        self.assertEqual(self.request("GET", "/jobs/" + "0" * 32)[0].status, 404)
        self.assertEqual(self.request("GET", "/jobs/..%2F..")[0].status, 404)
        self.assertEqual(self.request("GET", "/nothing")[0].status, 404)


def failing_once(original, when, error=None):
    """original, except that its first call for which when(*args) is true raises error (a full disk)."""
    state = {"failed": False}

    def wrapper(*args, **kwargs):
        if not state["failed"] and when(*args):
            state["failed"] = True
            raise error or OSError(errno.ENOSPC, "No space left on device")
        return original(*args, **kwargs)

    return wrapper


class TestContinuingModels(NodeTestCase):
    """A model to continue from, whichever trainer wrote it (plan 25a), on an OpenSplat node."""

    def resume_args(self, job):
        return self.request("GET", "/jobs/{}/result".format(job["id"]))[1].split(b"\nargs ")[1].decode()

    def test_info_says_what_a_model_needs_for_it_to_be_continued(self):
        info = self.request("GET", "/info")[1]
        self.assertEqual(info["continue_from"], {"properties": list(splatnode.SPLAT_PROPERTIES), "sh_degrees": [1, 2, 3]})
        self.assertIn("resume_steps", info["options"])

    def test_a_lichtfeld_model_is_rewritten_in_opensplats_form_and_continued_from_its_steps(self):
        job = self.wait(self.create("steps=60&resume_steps=30", body=training_zip(resume=fixture("lichtfeld-model.ply")))["id"])
        self.assertEqual((job["state"], job["step"]), ("completed", 60), job["error"])
        log = self.request("GET", "/jobs/{}/log".format(job["id"]))[1].decode()
        self.assertIn("Step 40:", log)
        self.assertNotIn("Step 30:", log)
        self.assertIn("--sh-degree 3", self.resume_args(job))  # the model's degree, from its 45 f_rest_
        self.assertEqual(self.files(job["id"]), ["job.json", "log.txt", "model.ply"])

    def test_opensplats_own_model_is_continued_as_it_is_from_its_own_steps(self):
        model = fixture("opensplat-model.ply")
        job = self.create("steps=600&resume_steps=7", body=training_zip(resume=model))
        self.assertEqual((job["resume_step"], job["resume_rewrite"]), (500, False))
        job = self.wait(job["id"])
        self.assertEqual(job["state"], "completed", job["error"])
        self.assertIn("Step 510:", self.request("GET", "/jobs/{}/log".format(job["id"]))[1].decode())

    def test_the_rewrite_keeps_every_splat_value_and_drops_what_opensplat_does_not_read(self):
        properties = ["red", *splat_properties(degree=1), "extra"]
        rows = [(200, *[float(i + 10 * v) for i in range(len(properties) - 2)], 7.0) for v in range(3)]
        path = os.path.join(self.data, "model.ply")
        with open(path, "wb") as f:
            f.write(make_ply(properties, rows, kinds={"red": "uchar", "extra": "double"}))
        splatnode.rewrite_for_opensplat(path, splatnode.read_ply_header(path), 1234, lambda: None)
        with open(path, "rb") as f:
            values, lines = read_ply(f.read())
        self.assertEqual(lines[2], "comment Generated by opensplat at iteration 1234")
        self.assertEqual(list(values), splatnode.opensplat_properties(1))
        for i, name in enumerate(splat_properties(degree=1)):
            self.assertEqual(values[name], [float(i + 10 * v) for v in range(3)], name)
        self.assertEqual(values["nx"], [0.0, 0.0, 0.0])
        with open(path, "rb") as f:
            self.assertEqual(splatnode.opensplat_step(splatnode.read_ply_header(path)), 1234)
        self.assertEqual(os.listdir(self.data).count("model.ply.rewrite"), 0)

    def test_the_fast_rewrite_of_float_models_matches_the_general_one(self):
        properties = splat_properties(degree=2, normals=True)
        rows = [tuple(float(v * 1000 + i) for i in range(len(properties))) for v in range(305)]
        paths = []
        # Chunks of 4 KiB: many of them, the last one short; and of 8 bytes: smaller than a vertex, one at a time (the
        # chunk is in bytes, so a model of very wide vertices is read a little at a time too)
        for chunk in (4096, 8):
            for name, extra in (("fast", []), ("general", ["extra"])):  # a double the rewrite drops: the general path
                path = os.path.join(self.data, f"{name}-{chunk}.ply")
                with open(path, "wb") as f:
                    f.write(make_ply(properties + extra, [row + (1.0,) * len(extra) for row in rows], kinds={"extra": "double"}))
                with mock.patch.object(splatnode, "REWRITE_CHUNK", chunk):
                    splatnode.rewrite_for_opensplat(path, splatnode.read_ply_header(path), 9, lambda: None)
                paths.append(path)
        contents = []
        for path in paths:
            with open(path, "rb") as f:
                contents.append(f.read())
        self.assertEqual(len(set(contents)), 1)

    def test_models_it_cant_continue_are_refused_with_the_reason_and_leave_nothing(self):
        degree_0 = make_ply(splat_properties(degree=0), [tuple(range(14))])
        no_rotation = make_ply(splat_properties(degree=1)[:-1], [tuple(range(22))])
        cut_short = make_ply(splat_properties(degree=1), [tuple(range(23))], vertices=2)
        odd_colours = make_ply([n if n != "f_rest_8" else "f_rest_9" for n in splat_properties(degree=1)], [tuple(range(23))])
        six_rest = make_ply([n for n in splat_properties(degree=1) if n not in ("f_rest_6", "f_rest_7", "f_rest_8")], [tuple(range(20))])
        listed = b"ply\nformat binary_little_endian 1.0\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n"
        ascii_model = b"ply\nformat ascii 1.0\nelement vertex 1\nproperty float x\nend_header\n1\n"
        for model, query, message in (
                (fixture("lichtfeld-model.ply"), "steps=60", "needs resume_steps"),
                (fixture("opensplat-model.ply"), "steps=500", "more than the model's steps (500)"),
                (degree_0, "steps=60&resume_steps=30", "OpenSplat can't continue a model of SH degree 0"),
                (no_rotation, "steps=60&resume_steps=30", "not a splat model: it has no rot_3"),
                (cut_short, "steps=60&resume_steps=30", "cut short"),
                (odd_colours, "steps=60&resume_steps=30", "colours' properties out of sequence"),
                (six_rest, "steps=60&resume_steps=30", "has 6 f_rest_ properties: no SH degree from 0 to 3"),
                (listed, "steps=60&resume_steps=30", "header line it can't read: element face 1"),
                (ascii_model, "steps=60&resume_steps=30", "not a binary little-endian .ply"),
                (b"ply\nformat binary_little_endian 1.0\n", "steps=60&resume_steps=30", "no end to its header")):
            response, data = self.request("POST", "/jobs?" + query, body=training_zip(resume=model))
            self.assertEqual(response.status, 400, message)
            self.assertIn(message, data["error"])
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_a_full_disk_while_rewriting_fails_the_job_with_the_reason_and_leaves_no_half_model(self):
        class Full(io.BytesIO):
            def write(self, data):
                if len(data) > 1000:  # the header goes in; the splats find the disk full
                    raise OSError(errno.ENOSPC, "No space left on device")
                return super().write(data)

        real_open = open

        def full_open(path, mode="r", *args, **kwargs):
            if str(path).endswith(".rewrite"):
                real_open(path, mode).close()  # the file is made, as on a real disk
                return Full()
            return real_open(path, mode, *args, **kwargs)

        with mock.patch.object(splatnode, "open", full_open, create=True):
            job = self.wait(self.create("steps=60&resume_steps=30", body=training_zip(resume=fixture("lichtfeld-model.ply")))["id"])
        self.assertEqual(job["state"], "failed")
        self.assertIn("Not enough disk space on the splat node to prepare the model", job["error"])
        self.assertFalse(any(name.endswith(".rewrite") for name in self.files(job["id"])))


class TestFailures(NodeTestCase):
    """Each failure is made to happen: the node must end it with a clear message and keep working."""

    def patch(self, owner, name, value):
        original = getattr(owner, name)
        setattr(owner, name, value)
        self.addCleanup(setattr, owner, name, original)
        return original

    def test_a_small_upload_that_unpacks_to_more_than_its_splats_or_the_disk_is_refused_before_it_is_written(self):
        # A model's header of two splats, then 50 MB that compress to almost nothing
        header = fixture("opensplat-model.ply")
        bomb = io.BytesIO()
        with zipfile.ZipFile(bomb, "w", zipfile.ZIP_DEFLATED) as z:
            for name in ("sparse/0/cameras.bin", "sparse/0/images.bin", "sparse/0/points3D.bin", "images/a.jpg"):
                z.writestr(name, b"x")
            z.writestr("resume.ply", header + bytes(50 << 20))
        response, data = self.request("POST", "/jobs?steps=1000&resume_steps=500", body=bomb.getvalue())
        self.assertEqual(response.status, 400, data)
        self.assertIn("more data than its splats", data["error"])
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])
        # A dataset that unpacks to more than the disk has left
        big = io.BytesIO()
        with zipfile.ZipFile(big, "w", zipfile.ZIP_DEFLATED) as z:
            for name in ("sparse/0/cameras.bin", "sparse/0/images.bin", "sparse/0/points3D.bin"):
                z.writestr(name, b"x")
            z.writestr("images/a.jpg", bytes(20 << 20))
        usage = shutil.disk_usage(self.data)
        self.patch(shutil, "disk_usage", lambda path: usage._replace(free=10 << 20))
        response, data = self.request("POST", "/jobs?steps=20", body=big.getvalue())
        self.assertEqual(response.status, 507, data)
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_a_damaged_model_in_the_upload_is_refused_as_a_bad_request(self):
        data = bytearray()
        good = io.BytesIO()
        with zipfile.ZipFile(good, "w", zipfile.ZIP_DEFLATED) as z:
            for name in ("sparse/0/cameras.bin", "sparse/0/images.bin", "sparse/0/points3D.bin", "images/a.jpg"):
                z.writestr(name, b"x")
            z.writestr("resume.ply", fixture("opensplat-model.ply") + os.urandom(3000))
        data[:] = good.getvalue()
        at = data.find(b"resume.ply") + len("resume.ply") + 200  # inside its compressed data
        data[at:at + 64] = b"\xff" * 64
        response, answer = self.request("POST", "/jobs?steps=1000&resume_steps=500", body=bytes(data))
        self.assertEqual(response.status, 400, answer)
        self.assertIn("could not be read from the dataset", answer["error"])
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_what_the_trainer_leaves_running_is_killed_when_it_exits(self):
        os.environ["FAKE_TRAINER"] = "orphan"
        os.environ["FAKE_TRAINER_PID"] = pid_file = os.path.join(self.data, "orphan.pid")
        self.addCleanup(os.environ.pop, "FAKE_TRAINER_PID", None)
        self.addCleanup(kill_listed, pid_file)  # whatever happens below, the child does not outlive the test
        started = time.monotonic()
        job = self.wait(self.create()["id"])
        self.assertEqual(job["state"], "completed", job["error"])
        self.assertLess(time.monotonic() - started, 8)  # not 10 s more waiting for the output to end
        with open(pid_file) as f:
            pid = int(f.read())
        for _ in range(50):
            try:
                os.kill(pid, 0)
            except ProcessLookupError:
                break
            time.sleep(0.1)
        else:
            os.kill(pid, signal.SIGKILL)
            self.fail("The trainer's child still runs")

    def test_a_job_canceled_while_its_model_is_rewritten_starts_no_trainer(self):
        node = self.server.node
        canceling = threading.Event()

        def slow_prepare(folder, job, beat):
            canceling.set()
            time.sleep(1.5)  # canceled meanwhile

        self.patch(node.adapter, "prepare", slow_prepare)
        job = self.create("steps=1000&resume_steps=500", body=training_zip(resume=fixture("opensplat-model.ply")))
        self.assertTrue(canceling.wait(10))
        self.request("POST", "/jobs/{}/cancel".format(job["id"]))
        self.assertEqual(self.wait(job["id"])["state"], "canceled")
        log = self.request("GET", "/jobs/{}/log".format(job["id"]))[1]
        self.assertNotIn(b"Using CUDA", log if isinstance(log, bytes) else log.encode())

    def test_clients_that_never_finish_their_request_hold_at_most_a_set_number_of_threads(self):
        self.patch(splatnode, "MAX_CONNECTIONS", 3)
        self.server.slots = threading.BoundedSemaphore(3)
        idle = []
        for _ in range(3):  # connected, a header begun, never finished (no token needed)
            s = socket.create_connection(("127.0.0.1", self.port))
            s.sendall(b"GET /info HTTP/1.1\r\nHost: x\r\n")
            idle.append(s)
            self.addCleanup(s.close)
        time.sleep(0.3)
        late = socket.create_connection(("127.0.0.1", self.port))
        self.addCleanup(late.close)
        late.settimeout(5)
        self.assertIn(b"503", late.recv(100))
        for s in idle:
            s.close()
        for _ in range(50):  # their threads end with them, and the node answers again
            try:
                if self.request("GET", "/info")[0].status == 200:
                    break
            except OSError:
                pass
            time.sleep(0.1)
        else:
            self.fail("The node did not answer once the idle clients left")

    def test_a_full_disk_as_a_job_starts_fails_that_job_and_the_next_one_trains(self):
        node = self.server.node
        self.patch(type(node), "save", failing_once(type(node).save, lambda _, job: job["state"] == "running"))
        first = self.wait(self.create()["id"])
        self.assertEqual(first["state"], "failed")
        self.assertIn("No space left on device", first["error"])
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")
        self.assertEqual(self.request("GET", "/health", token="")[0].status, 200)

    def test_a_full_disk_as_a_job_ends_does_not_stop_the_next_one(self):
        node = self.server.node
        self.patch(type(node), "save", failing_once(type(node).save, lambda _, job: job["state"] == "completed"))
        first = self.wait(self.create()["id"])
        self.assertIn(first["state"], splatnode.FINISHED)
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")

    def test_a_full_disk_during_an_upload_is_answered_and_leaves_nothing(self):
        self.patch(splatnode, "check_dataset", failing_once(splatnode.check_dataset, lambda *_: True))
        response, data = self.request("POST", "/jobs?steps=20", body=training_zip())
        self.assertEqual(response.status, 507)
        self.assertIn("No space left on device", data["error"])
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def slow_unpacking(self):
        original = splatnode.Node.unpack_file

        def slow(node, *args):
            time.sleep(0.3)
            return original(node, *args)

        self.patch(splatnode.Node, "unpack_file", slow)

    def trainer_ran(self, job_id):
        with open(os.path.join(self.data, "jobs", job_id, "log.txt"), "rb") as f:
            return b"Using CUDA" in f.read()

    def test_a_dataset_with_a_damaged_file_fails_before_the_trainer_and_the_next_one_trains(self):
        data = io.BytesIO()
        with zipfile.ZipFile(data, "w") as z:
            for name in splatnode.REQUIRED_FILES:
                z.writestr(name, b"x")
            z.writestr("images/a.jpg", b"photo" * 100)
        # The central directory still reads (the upload's check passes); the photo's bytes no longer match its CRC
        body = data.getvalue().replace(b"photo" * 100, b"PHOTO" * 100)
        job = self.wait(self.create(body=body)["id"])
        self.assertEqual(job["state"], "failed")
        self.assertIn("The dataset could not be unpacked: Bad CRC-32", job["error"])
        self.assertFalse(self.trainer_ran(job["id"]))
        self.assertEqual(self.files(job["id"]), ["job.json", "log.txt"])
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")

    def test_a_full_disk_while_unpacking_fails_that_job_and_the_next_one_trains(self):
        self.patch(splatnode.Node, "unpack_file", failing_once(splatnode.Node.unpack_file, lambda *_: True))
        job = self.wait(self.create()["id"])
        self.assertEqual(job["state"], "failed")
        self.assertEqual(job["error"], "Not enough disk space on the splat node to unpack the dataset")
        self.assertFalse(self.trainer_ran(job["id"]))
        self.assertEqual(self.files(job["id"]), ["job.json", "log.txt"])
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")

    def test_a_job_canceled_while_unpacking_stops_before_the_trainer_starts(self):
        self.slow_unpacking()
        job = self.create()
        self.wait(job["id"], ("running",))
        self.request("POST", "/jobs/{}/cancel".format(job["id"]))
        self.assertEqual(self.wait(job["id"])["state"], "canceled")
        self.assertFalse(self.trainer_ran(job["id"]))
        self.assertEqual(self.files(job["id"]), ["job.json", "log.txt"])

    def test_a_job_deleted_while_unpacking_leaves_nothing(self):
        self.slow_unpacking()
        job = self.create()
        self.wait(job["id"], ("running",))
        self.assertEqual(self.request("DELETE", "/jobs/" + job["id"])[0].status, 200)
        self.wait_gone(job["id"])

    def test_stopping_the_node_while_unpacking_ends_the_job_without_the_trainer(self):
        self.slow_unpacking()
        job = self.create()
        self.wait(job["id"], ("running",))
        self.stop()
        self.assertFalse(self.server.node.worker.is_alive())
        self.assertFalse(self.trainer_ran(job["id"]))
        with open(os.path.join(self.data, "jobs", job["id"], "job.json")) as f:
            saved = json.load(f)
        self.assertEqual((saved["state"], saved["error"]), ("failed", "The splat node was stopped while this job was training"))

    def test_info_answers_at_once_while_nvidia_smi_is_slow_under_a_training(self):
        node = self.server.node
        reading = {"name": "GPU", "memory_total": 8000, "memory_used": 100}
        self.patch(splatnode, "gpu_info", lambda: [dict(reading)])
        self.assertEqual(self.request("GET", "/info")[1]["gpu"], reading)  # idle: asked at once
        os.environ["FAKE_TRAINER"] = "slow"
        job = self.create("steps=100")
        self.wait_for_a_step(job["id"])
        released = threading.Event()
        self.addCleanup(released.set)
        self.patch(splatnode, "gpu_info", lambda: released.wait(30) and None)  # slower than a client waits
        self.patch(splatnode, "GPU_REFRESH", 0)
        for _ in range(3):
            started = time.monotonic()
            info = self.request("GET", "/info")[1]
            self.assertLess(time.monotonic() - started, 2)
            self.assertEqual((info["gpu"], info["running"]), (reading, job["id"]))
        released.set()  # it answers nothing in the end: the reading from before the training stands
        for _ in range(100):
            if not node.gpu_refreshing:
                break
            time.sleep(0.05)
        self.assertEqual(self.request("GET", "/info")[1]["gpu"], reading)

    TWO_GPUS = (
        {"index": 0, "uuid": "GPU-aaaaaaaa-0000-0000-0000-000000000000", "name": "NVIDIA GeForce GTX 1080",
         "memory_total": 8192, "memory_used": 300, "compute_cap": "6.1"},
        {"index": 1, "uuid": "GPU-bbbbbbbb-0000-0000-0000-000000000000", "name": "NVIDIA GeForce RTX 3060",
         "memory_total": 12288, "memory_used": 200, "compute_cap": "8.6"},
    )

    def test_info_lists_every_gpu_and_whether_the_image_runs_on_it(self):
        self.patch(splatnode, "gpu_info", lambda: [dict(g) for g in self.TWO_GPUS])
        info = self.request("GET", "/info")[1]
        self.assertEqual([(g["uuid"], g["compatible"]) for g in info["gpus"]],
                         [(self.TWO_GPUS[0]["uuid"], False), (self.TWO_GPUS[1]["uuid"], True)])
        self.assertEqual(info["gpu"], self.TWO_GPUS[1])  # the one a job would train on: the first that fits
        self.assertTrue(info["supports"]["gpu"])

    def job_log(self, query):
        job = self.wait(self.create(query)["id"])
        self.assertEqual(job["state"], "completed", job)
        return self.request("GET", "/jobs/{}/log".format(job["id"]))[1].decode()

    def test_with_several_gpus_a_job_trains_on_the_first_its_image_runs_on(self):
        self.patch(splatnode, "gpu_info", lambda: [dict(g) for g in self.TWO_GPUS])
        log = self.job_log("steps=20")
        self.assertIn("CUDA_VISIBLE_DEVICES=" + self.TWO_GPUS[1]["uuid"], log)
        self.assertIn("Training on GPU 1, NVIDIA GeForce RTX 3060 (automatic: the first GPU this node's image runs on)", log)

    def test_a_job_given_a_gpu_trains_on_it(self):
        third = dict(self.TWO_GPUS[1], index=2, uuid="GPU-cccccccc-0000-0000-0000-000000000000", name="NVIDIA RTX A4000")
        self.patch(splatnode, "gpu_info", lambda: [dict(g) for g in self.TWO_GPUS] + [dict(third)])
        log = self.job_log("steps=20&gpu=" + third["uuid"])
        self.assertIn("CUDA_VISIBLE_DEVICES=" + third["uuid"], log)
        self.assertIn("(the GPU given to this node)", log)

    def test_a_gpu_given_that_is_gone_or_does_not_fit_is_replaced_by_automatic(self):
        self.patch(splatnode, "gpu_info", lambda: [dict(g) for g in self.TWO_GPUS])
        for given in ("GPU-dddddddd-0000-0000-0000-000000000000", self.TWO_GPUS[0]["uuid"]):  # gone; a GTX 10 here
            log = self.job_log("steps=20&gpu=" + given)
            self.assertIn("CUDA_VISIBLE_DEVICES=" + self.TWO_GPUS[1]["uuid"], log)
            self.assertIn(f"automatic: the GPU given to this node ({given}) is not one it can use here", log)

    def test_the_legacy_node_trains_on_the_gtx_10_beside_a_newer_gpu(self):
        self.patch(splatnode, "VARIANT", "legacy")
        self.patch(splatnode, "gpu_info", lambda: [dict(g) for g in self.TWO_GPUS])
        self.assertIn("CUDA_VISIBLE_DEVICES=" + self.TWO_GPUS[0]["uuid"], self.job_log("steps=20"))

    def test_with_one_gpu_the_trainer_finds_it_itself_as_before(self):
        self.patch(splatnode, "gpu_info", lambda: [dict(self.TWO_GPUS[1])])
        log = self.job_log("steps=20&gpu=" + self.TWO_GPUS[1]["uuid"])
        self.assertNotIn("CUDA_VISIBLE_DEVICES", log)
        self.assertNotIn("Training on GPU", log)

    def test_a_job_whose_gpu_reading_fails_trains_on_its_gpu_from_the_last_reading_and_says_so(self):
        third = dict(self.TWO_GPUS[1], index=2, uuid="GPU-cccccccc-0000-0000-0000-000000000000", name="NVIDIA RTX A4000")
        self.patch(splatnode, "gpu_info", lambda: [dict(g) for g in self.TWO_GPUS] + [dict(third)])
        self.request("GET", "/info")  # the node's reading
        self.patch(splatnode, "gpu_info", lambda: None)  # nvidia-smi timed out at the job's start
        log = self.job_log("steps=20&gpu=" + third["uuid"])
        self.assertIn("CUDA_VISIBLE_DEVICES=" + third["uuid"], log)
        self.assertIn("nvidia-smi gave no reading of the GPUs: the node's last reading is used", log)
        self.assertIn("(the GPU given to this node)", log)

    def test_a_job_with_no_gpu_reading_at_all_says_the_trainer_finds_its_gpu(self):
        self.patch(splatnode, "gpu_info", lambda: 1 / 0)
        log = self.job_log("steps=20&gpu=" + self.TWO_GPUS[1]["uuid"])
        self.assertNotIn("CUDA_VISIBLE_DEVICES", log)
        self.assertIn("nvidia-smi gave no reading of the GPUs: the trainer finds its GPU itself", log)

    def test_a_trainer_that_fails_to_start_leaves_no_gpu_in_use(self):
        self.patch(splatnode, "gpu_info", lambda: [dict(g) for g in self.TWO_GPUS])
        self.patch(splatnode.Node, "command", lambda node, job: [os.path.join(self.data, "no-such-trainer")])
        job = self.wait(self.create("steps=20")["id"])
        self.assertEqual(job["state"], "failed")
        self.assertIsNone(self.server.node.job_gpu)

    def test_a_gpu_that_is_not_a_uuid_is_refused(self):
        response, answer = self.request("POST", "/jobs?steps=20&gpu=1", body=training_zip())
        self.assertEqual(response.status, 400)
        self.assertIn("GPU's UUID", answer["error"])

    def test_a_node_whose_gpu_stops_answering_while_idle_says_it_has_none(self):
        node = self.server.node
        self.patch(splatnode, "GPU_REFRESH", 0)
        self.patch(splatnode, "gpu_info", lambda: [{"name": "GPU", "memory_total": 8000, "memory_used": 100}])
        self.assertEqual(self.request("GET", "/info")[1]["gpu"]["name"], "GPU")
        self.patch(splatnode, "gpu_info", lambda: 1 / 0)  # a reading that raises is logged, never the end of the thread or the answer
        for _ in range(100):
            if self.request("GET", "/info")[1]["gpu"] is None:
                break
            time.sleep(0.05)
        self.assertIsNone(self.request("GET", "/info")[1]["gpu"])
        self.assertFalse(node.gpu_refreshing)

    def test_a_client_that_hangs_up_before_its_answer_is_logged_in_one_line(self):
        said = []
        self.patch(splatnode, "log", said.append)

        def hang_up(handler, data):
            raise BrokenPipeError(errno.EPIPE, "Broken pipe")
        self.patch(splatnode.Handler, "send_body", hang_up)
        with self.assertRaises((http.client.HTTPException, ConnectionError)):
            self.request("GET", "/info")
        self.assertEqual(said, ["GET /info: the client hung up before its answer"])

    def test_an_unexpected_error_is_answered_with_its_message(self):
        self.patch(type(self.server.node), "info", lambda self: 1 / 0)
        response, data = self.request("GET", "/info")
        self.assertEqual(response.status, 500)
        self.assertIn("division by zero", data["error"])

    def test_a_damaged_job_file_is_set_aside_and_the_node_starts(self):
        good, damaged, unreadable = (self.wait(self.create()["id"]) for _ in range(3))
        self.stop()
        with open(os.path.join(self.data, "jobs", damaged["id"], "job.json"), "w") as f:
            f.write('{"id": "x"}')
        with open(os.path.join(self.data, "jobs", unreadable["id"], "job.json"), "w") as f:
            f.write("not json")
        self.start()
        self.assertEqual(self.request("GET", "/jobs/" + good["id"])[1]["state"], "completed")
        for job in (damaged, unreadable):
            self.assertEqual(self.request("GET", "/jobs/" + job["id"])[0].status, 404)
        self.assertEqual(sorted(os.listdir(os.path.join(self.data, "broken"))), sorted([damaged["id"], unreadable["id"]]))
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")

    def test_a_job_file_with_a_field_of_the_wrong_type_is_set_aside_and_the_queue_goes_on(self):
        good = self.wait(self.create()["id"])
        broken = []
        for field, value in (("finished", "yesterday"), ("finished", float("inf")), ("created", True), ("started", [1]),
                             ("progress", "x"), ("step", None), ("error", 3), ("size", 1.5), ("resume", "no"),
                             ("ref", {}), ("gpu", 1), ("trained_steps", "20"), ("options", {"steps": "many"})):
            job = self.wait(self.create()["id"])
            path = os.path.join(self.data, "jobs", job["id"], "job.json")
            with open(path) as f:
                saved = json.load(f)
            saved[field] = value
            with open(path, "w") as f:
                json.dump(saved, f)
            broken.append(job["id"])
        self.stop()
        self.start()
        self.assertEqual(self.request("GET", "/jobs/" + good["id"])[1]["state"], "completed")
        self.assertEqual(sorted(os.listdir(os.path.join(self.data, "broken"))), sorted(broken))
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")  # the queue goes on
        self.assertTrue(self.request("GET", "/health")[1]["ok"])

    def test_a_trainer_that_ignores_sigterm_is_killed_after_the_grace_period(self):
        os.environ["FAKE_TRAINER"] = "stubborn"
        job = self.create()
        self.wait_for_a_step(job["id"])
        canceling = self.request("POST", "/jobs/{}/cancel".format(job["id"]))[1]
        self.assertNotIn("canceling", canceling)
        self.assertEqual(self.wait(job["id"])["state"], "canceled")
        os.environ.pop("FAKE_TRAINER")
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")

    def test_deleting_a_job_whose_trainer_ignores_sigterm_answers_at_once(self):
        os.environ["FAKE_TRAINER"] = "stubborn"
        job = self.create()
        self.wait_for_a_step(job["id"])
        started = time.monotonic()
        self.assertEqual(self.request("DELETE", "/jobs/" + job["id"])[0].status, 200)
        self.assertLess(time.monotonic() - started, 0.5)
        self.assertEqual(self.request("GET", "/jobs/" + job["id"])[0].status, 404)
        self.wait_gone(job["id"])

    def test_stopping_the_node_ends_a_trainer_that_ignores_sigterm(self):
        os.environ["FAKE_TRAINER"] = "stubborn"
        job = self.create()
        self.wait_for_a_step(job["id"])
        process = self.server.node.process
        self.stop()
        self.assertIsNotNone(process.poll())
        self.assertFalse(self.server.node.worker.is_alive())

    def test_a_trainer_that_goes_silent_is_stopped_and_its_job_says_why(self):
        self.server.node.stall_seconds = 1
        os.environ["FAKE_TRAINER"] = "silent"
        job = self.wait(self.create()["id"])
        self.assertEqual(job["state"], "failed")
        self.assertIn("printed nothing for", job["error"])

    def test_an_upload_that_stalls_is_dropped_and_leaves_nothing(self):
        self.assertIsNotNone(splatnode.Handler.timeout)
        self.patch(splatnode.Handler, "timeout", 0.5)
        stalled = socket.create_connection(("127.0.0.1", self.port))
        self.addCleanup(stalled.close)
        stalled.sendall(b"POST /jobs HTTP/1.1\r\nAuthorization: Bearer secret\r\nContent-Length: 100000\r\n\r\nxx")
        time.sleep(0.2)
        self.assertEqual(len(os.listdir(os.path.join(self.data, "jobs"))), 1)
        time.sleep(1)
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")

    def test_two_uploads_at_once_cannot_count_on_the_same_free_space(self):
        body = training_zip()
        usage = shutil.disk_usage(self.data)
        self.patch(splatnode.shutil, "disk_usage", lambda _: usage._replace(free=int(len(body) * 4)))
        first = socket.create_connection(("127.0.0.1", self.port))
        self.addCleanup(first.close)
        headers = f"POST /jobs HTTP/1.1\r\nAuthorization: Bearer secret\r\nContent-Length: {len(body)}\r\n\r\n"
        first.sendall(headers.encode() + body[:10])
        time.sleep(0.2)
        response, data = self.request("POST", "/jobs?steps=20", body=body)
        self.assertEqual(response.status, 507, data)

    def test_when_the_worker_thread_ends_health_says_so_and_the_node_is_told(self):
        node = self.server.node
        self.patch(type(node), "next_job", lambda self: (_ for _ in ()).throw(SystemExit()))
        with node.lock:
            node.lock.notify_all()
        self.create()
        node.worker.join(5)
        self.assertFalse(node.worker.is_alive())
        self.assertEqual(self.worker_deaths, [True])
        response, data = self.request("GET", "/health", token="")
        self.assertEqual(response.status, 503)
        self.assertFalse(data["ok"])

    def test_a_trainer_that_survives_sigkill_fails_its_job_and_ends_the_worker(self):
        node = self.server.node
        node.kill_wait = 0.5
        os.environ["FAKE_TRAINER"] = "stubborn"
        job = self.create()
        self.wait_for_a_step(job["id"])
        process = node.process
        self.addCleanup(process.kill)
        self.patch(node, "signal", lambda process, sig: None)  # as if stuck in the driver
        self.request("POST", "/jobs/{}/cancel".format(job["id"]))
        node.worker.join(10)
        self.assertFalse(node.worker.is_alive())
        self.assertEqual(self.worker_deaths, [True])
        failed = self.request("GET", "/jobs/" + job["id"])[1]
        self.assertEqual((failed["state"], failed["error"]),
                         ("failed", "The trainer could not be stopped: the splat node restarts"))

    def test_a_worker_that_stops_beating_ends_the_process(self):
        node = self.server.node
        self.patch(type(node), "beat", lambda self: None)
        node.heartbeat -= node.HEARTBEAT_LIMIT + 1
        for _ in range(40):
            if self.worker_deaths:
                break
            time.sleep(0.1)
        self.assertEqual(self.worker_deaths, [True])

    def test_a_running_job_deleted_does_not_come_back_after_a_restart(self):
        node = self.server.node
        os.environ["FAKE_TRAINER"] = "slow"
        job = self.create()
        self.wait(job["id"], ("running",))
        # The node stops before the trainer has, as in a crash: the job's folder is still there
        self.patch(type(node), "finish_job", lambda self, job_id, state, error=None: None)
        self.assertEqual(self.request("DELETE", "/jobs/" + job["id"])[0].status, 200)
        self.stop()
        os.environ.pop("FAKE_TRAINER")
        self.start()
        self.assertEqual(self.request("GET", "/jobs/" + job["id"])[0].status, 404)
        self.assertFalse(os.path.exists(os.path.join(self.data, "jobs", job["id"])))

    def test_a_worker_that_stops_beating_shows_in_health(self):
        node = self.server.node
        node.heartbeat -= node.HEARTBEAT_LIMIT + 1
        self.patch(type(node), "beat", lambda self: None)
        self.assertEqual(self.request("GET", "/health", token="")[0].status, 503)

    def test_an_illegal_state_change_is_refused(self):
        job = self.wait(self.create()["id"])
        with self.assertRaises(splatnode.IllegalTransition):
            self.server.node.transition(job["id"], "running")
        self.assertEqual(self.request("GET", "/jobs/" + job["id"])[1]["state"], "completed")

    def test_a_job_is_answered_while_a_finished_jobs_files_are_deleted(self):
        real, deleting = shutil.rmtree, threading.Event()

        def slow_rmtree(*args, **kwargs):  # as the photos of a large task take
            deleting.set()
            time.sleep(2)
            real(*args, **kwargs)

        self.patch(splatnode.shutil, "rmtree", slow_rmtree)
        job = self.create()
        self.assertTrue(deleting.wait(10))
        started = time.monotonic()
        self.request("GET", "/jobs/" + job["id"])
        self.assertLess(time.monotonic() - started, 1)

    def test_a_wrong_method_is_told_what_is_allowed_and_head_answers_like_get(self):
        response, data = self.request("PUT", "/jobs")
        self.assertEqual(response.status, 405)
        self.assertEqual(response.getheader("Allow"), "GET, HEAD, POST")
        response, data = self.request("HEAD", "/health", token="")
        self.assertEqual((response.status, data), (200, b""))


class TestTrainerOutput(unittest.TestCase):
    """OpenSplat's own words. opensplat-output.txt is a real run at the node's pinned commit (HomerunObliqueRGB, 959
    photos at 1,600 px, 3,000 steps, 2026-11-16), as it printed it. opensplat-out-of-memory.txt is what an uncaught
    allocation failure prints, its message taken from the pinned libtorch (libc10_cuda.so): this GPU, under WSL,
    spills into the computer's memory instead of running out. Capture both again when the pin changes."""

    def lines(self, name):
        with open(os.path.join(os.path.dirname(__file__), name), "rb") as f:
            return f.read().splitlines(keepends=True)

    def test_every_step_line_of_a_real_run_gives_its_step_and_progress(self):
        lines = self.lines("opensplat-output.txt")
        steps = [splatnode.step_of(line) for line in lines]
        found = [s for s in steps if s is not None]
        self.assertEqual(len(found), sum(1 for line in lines if line.startswith(b"Step ")))
        self.assertEqual(found[0], (10, 0))
        self.assertEqual(found[-1], (3000, 100))
        self.assertEqual(found, sorted(found))

    def test_a_real_run_that_ended_badly_is_not_called_out_of_memory(self):
        tail = b"".join(self.lines("opensplat-output.txt")[-5:]).decode()
        self.assertEqual(splatnode.explain(1, tail), "The trainer ended with code 1: Wrote model.ply")

    def test_running_out_of_gpu_memory_is_named(self):
        tail = b"".join(self.lines("opensplat-out-of-memory.txt")).decode()
        self.assertIn("ran out of memory", splatnode.explain(-6, tail))

    def test_a_gpu_the_image_has_no_code_for_is_sent_to_the_legacy_node(self):
        # opensplat-no-kernel-image.txt: the legacy image (CUDA 12.6, built for GTX 10 to Volta) on an RTX 5060
        # (Brighton Beach, 15 photos at 800 px, 2026-12-01), as it printed it
        tail = b"".join(self.lines("opensplat-no-kernel-image.txt")).decode()
        error = splatnode.explain(-6, tail)
        # install refuses while a node is installed: upgrade moves an OpenSplat node to the legacy image
        self.assertIn("A GTX 10 series GPU needs the legacy splat node", error)
        self.assertIn("run splatnode.sh upgrade (with the node's --name, if it has one), which moves it to the legacy", error)
        self.assertNotIn("install", error)

    def test_lichtfeld_on_a_gpu_it_has_no_code_for_is_told_to_reinstall_with_the_legacy_node(self):
        tail = b"".join(self.lines("opensplat-no-kernel-image.txt")).decode()
        error = splatnode.explain(-6, tail, splatnode.TRAINERS["lichtfeld"])
        self.assertIn("uninstall this node, then install it again with splatnode.sh install --trainer opensplat-legacy", error)
        self.assertNotIn("upgrade", error)

    def test_on_the_legacy_node_a_gpu_too_new_is_sent_to_the_standard_node(self):
        tail = b"".join(self.lines("opensplat-no-kernel-image.txt")).decode()
        variant = splatnode.VARIANT
        self.addCleanup(setattr, splatnode, "VARIANT", variant)
        splatnode.VARIANT = "legacy"
        error = splatnode.explain(-6, tail)
        self.assertIn("too new for the legacy splat node", error)
        self.assertIn("run splatnode.sh upgrade (with the node's --name, if it has one), which moves it to the standard", error)
        self.assertNotIn("install", error)


    def test_a_cuda_error_before_a_stack_trace_is_named_rather_than_the_traces_last_frame(self):
        # The standard image's real failure on a GTX 1080 (2026-12-02) was shown as "frame #24: <unknown function>"
        lines = [line.decode() for line in self.lines("opensplat-no-kernel-image.txt")]
        cause = "CUDA error: an illegal memory access was encountered"
        tail = "".join(line for line in lines if "no kernel image" not in line)
        error = splatnode.explain(1, tail, cause=cause + "\n")
        self.assertEqual(error, "The trainer ended with code 1: " + cause)


# nvidia-smi-*.txt: the real nvidia-smi's answers to the queries splatnode.py and splatnode.sh run, on an RTX 5060 Laptop
# GPU, driver 615.83 under WSL (KMD 617.71, CUDA 13.4; 2026-12-02), its UUID replaced by a made-up one. The GPU they read
SAMPLE_GPU = {"index": 0, "uuid": "GPU-5060aaaa-0000-0000-0000-000000000000", "name": "NVIDIA GeForce RTX 5060 Laptop GPU",
              "memory_total": 8151, "memory_used": 2248, "compute_cap": "12.0"}


class TestGpuInfo(unittest.TestCase):
    """nvidia-smi's reading: name, memory and compute capability (an older nvidia-smi has no compute_cap)."""

    def run_with(self, answers):
        calls = []

        def run(cmd, **kwargs):
            calls.append(cmd)
            answer = answers[len(calls) - 1]
            if isinstance(answer, Exception):
                raise answer
            return subprocess.CompletedProcess(cmd, 0, stdout=answer, stderr="")
        original = splatnode.subprocess.run
        splatnode.subprocess.run = run
        self.addCleanup(setattr, splatnode.subprocess, "run", original)
        return splatnode.gpu_info(), calls

    def test_the_reading_has_every_gpu_with_its_uuid_and_compute_capability(self):
        reading, _ = self.run_with([("0, GPU-8a535f65-8106-f04c-b4fc-e4c5a3716f27, NVIDIA GeForce GTX 1080, 8192, 300, 6.1\n"
                                     "1, GPU-bbbbbbbb-0000-0000-0000-000000000000, NVIDIA RTX A4000, Laptop, 16384, 10, 8.6\n")])
        self.assertEqual(reading, [
            {"index": 0, "uuid": "GPU-8a535f65-8106-f04c-b4fc-e4c5a3716f27", "name": "NVIDIA GeForce GTX 1080",
             "memory_total": 8192, "memory_used": 300, "compute_cap": "6.1"},
            {"index": 1, "uuid": "GPU-bbbbbbbb-0000-0000-0000-000000000000", "name": "NVIDIA RTX A4000, Laptop",
             "memory_total": 16384, "memory_used": 10, "compute_cap": "8.6"},
        ])

    def test_an_nvidia_smi_without_compute_cap_still_gives_the_name_and_memory(self):
        refused = subprocess.CalledProcessError(2, "nvidia-smi", stderr='Field "compute_cap" is not a valid field')
        reading, calls = self.run_with([refused, "0, GPU-8a535f65-8106-f04c-b4fc-e4c5a3716f27, NVIDIA GeForce GTX 1080, 8192, 300\n"])
        self.assertEqual(reading, [{"index": 0, "uuid": "GPU-8a535f65-8106-f04c-b4fc-e4c5a3716f27",
                                    "name": "NVIDIA GeForce GTX 1080", "memory_total": 8192, "memory_used": 300,
                                    "compute_cap": None}])
        self.assertEqual(len(calls), 2)

    def test_a_real_reading_gives_the_gpu(self):
        reading, calls = self.run_with([fixture("nvidia-smi-query.txt").decode()])
        self.assertEqual(reading, [SAMPLE_GPU])
        self.assertEqual(calls, [["nvidia-smi", "--query-gpu=index,uuid,name,memory.total,memory.used,compute_cap",
                                  "--format=csv,noheader,nounits"]])

    def test_a_real_reading_without_compute_cap_gives_the_gpu(self):
        refused = subprocess.CalledProcessError(2, "nvidia-smi", stderr='Field "compute_cap" is not a valid field')
        reading, calls = self.run_with([refused, fixture("nvidia-smi-query-without-compute-cap.txt").decode()])
        self.assertEqual(reading, [dict(SAMPLE_GPU, compute_cap=None)])
        self.assertEqual(calls[1][1], "--query-gpu=index,uuid,name,memory.total,memory.used")

    def test_a_field_nvidia_smi_cannot_read_for_one_gpu_keeps_every_gpu(self):
        # nvidia-smi prints [N/A] for a reading a GPU does not give (memory on some GPUs): the real line, so changed
        line = fixture("nvidia-smi-query.txt").decode().strip()
        other = line.replace("0, GPU-5060aaaa", "1, GPU-5060bbbb").replace(", 2248,", ", [N/A],").replace("12.0", "[N/A]")
        self.assertEqual(other.count("[N/A]"), 2)
        reading, _ = self.run_with([line + "\n" + other + "\n"])
        unreadable = dict(SAMPLE_GPU, index=1, uuid="GPU-5060bbbb-0000-0000-0000-000000000000", memory_used=None,
                          compute_cap=None)
        self.assertEqual(reading, [SAMPLE_GPU, unreadable])
        self.assertEqual(splatnode.pick_gpu(reading, unreadable["uuid"])[0], unreadable)  # it can still be given

    def test_the_image_fits_its_own_gpus_and_one_that_cannot_say(self):
        variant = splatnode.VARIANT
        self.addCleanup(setattr, splatnode, "VARIANT", variant)
        for splatnode.VARIANT, fits in ((None, {"6.1": False, "7.0": False, "7.5": True, "12.0": True, None: True}),
                                        ("legacy", {"5.2": False, "6.1": True, "7.0": True, "7.5": False, None: True})):
            self.assertEqual({cap: splatnode.gpu_fits({"compute_cap": cap}) for cap in fits}, fits)



class TestOutputLimits(unittest.TestCase):
    def test_output_that_never_ends_a_line_is_cut_into_lines_of_a_bounded_size(self):
        chunks = [b"x" * 65536] * 40 + [b""]
        started = time.monotonic()
        pieces = list(splatnode.segments(iter(chunks).__next__))
        self.assertLess(time.monotonic() - started, 5)
        self.assertLessEqual(max(len(line) for line, _ in pieces), splatnode.LINE_LIMIT + 65536)
        self.assertEqual(sum(len(line) for line, complete in pieces if complete), 40 * 65536)

    def test_a_progress_line_cut_mid_write_is_not_read_as_another_step(self):
        adapter = splatnode.TRAINERS["lichtfeld"]
        job = {"options": {"steps": 30000}, "resume": False}
        self.assertIsNone(adapter.step_of(b"Training [00:01:00] 5% [=====>   ] 1500/30", job))
        self.assertEqual(adapter.step_of(b"Training [00:01:00] 5% [=====>   ] 1500/30000 loss", job), (1500, 5))


class TestSettings(unittest.TestCase):
    def setUp(self):
        self.logged = []
        patcher = mock.patch.object(splatnode, "log", self.logged.append)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_a_setting_left_empty_or_unset_is_its_default(self):
        self.assertEqual(splatnode.setting({}, "SPLATNODE_STALL_MINUTES", 30, 1), 30)
        self.assertEqual(splatnode.setting({"SPLATNODE_STALL_MINUTES": ""}, "SPLATNODE_STALL_MINUTES", 30, 1), 30)
        self.assertEqual(splatnode.setting({"SPLATNODE_STALL_MINUTES": "45"}, "SPLATNODE_STALL_MINUTES", 30, 1), 45)
        self.assertEqual(self.logged, [])

    def test_a_setting_that_is_not_a_number_or_too_small_is_named_in_the_log_and_its_default_used(self):
        for value in ("abc", "0", "-5", "nan", "inf"):
            self.logged.clear()
            env = {"SPLATNODE_KEEP_HOURS": value}
            self.assertEqual(splatnode.setting(env, "SPLATNODE_KEEP_HOURS", 48, 1), 48, value)
            self.assertEqual(len(self.logged), 1)
            self.assertIn("SPLATNODE_KEEP_HOURS", self.logged[0])
            self.assertIn(repr(value), self.logged[0])


if __name__ == "__main__":
    unittest.main()



class TestLichtFeldOutput(unittest.TestCase):
    """LichtFeld Studio's own words, as a terminal gets them (colours, carriage returns), from real runs of the
    pinned commit in the node's image on the check task (217 photos at 1,600 px, 2026-11-25): lichtfeld-output.txt a
    300-step training, lichtfeld-failure.txt a missing dataset, lichtfeld-stopped.txt the end of a training stopped
    with SIGTERM at step 5,326. lichtfeld-out-of-memory.txt is composed from its two allocation failure messages
    (core/memory_pressure.cpp at the pin), in its log's form: this GPU, under WSL, spills into the computer's memory
    instead of running out (two trainings at once, and 4,032 px photos with a 50,000,000 cap, only slowed down).
    Capture them again when the pin changes."""

    adapter = splatnode.TRAINERS["lichtfeld"]

    def read(self, name):
        with open(os.path.join(os.path.dirname(__file__), name), "rb") as f:
            data = f.read()
        chunks = iter([data, b""])
        return lambda: next(chunks)

    def lines(self, name):
        return [(splatnode.ANSI.sub(b"", line), done) for line, done in splatnode.segments(self.read(name))]

    def test_a_real_runs_progress_gives_its_steps(self):
        found = [self.adapter.step_of(line, {"options": {}}) for line, _ in self.lines("lichtfeld-output.txt")]
        self.assertEqual([s for s in found if s], [(100, 33), (200, 66)])

    def test_a_continued_runs_steps_count_from_its_models(self):
        job = {"options": {"resume_steps": 7000}, "resume": True}
        found = [self.adapter.step_of(line, job) for line, _ in self.lines("lichtfeld-stopped.txt")]
        self.assertIn((12300, 17), [s for s in found if s])

    def test_every_redraw_of_its_progress_bar_is_a_line_and_looks_like_a_step(self):
        lines = [line for line, _ in self.lines("lichtfeld-output.txt") if self.adapter.looks_like_a_step(line)]
        self.assertEqual(len(lines), 3)  # "Initializing...", then steps 100 and 200
        self.assertTrue(lines[0].endswith(b"Initializing..."))

    def test_a_real_failure_is_named_by_its_error_line_and_not_out_of_memory(self):
        tail = b"\n".join(line for line, _ in self.lines("lichtfeld-failure.txt")).decode()
        error = splatnode.explain(1, tail, self.adapter)
        self.assertTrue(error.startswith("The trainer ended with code 1: ["), error)
        self.assertIn("Failed to load training data: Failed to load dataset: [Path not found] /data/nonexistent", error)

    def test_its_out_of_memory_failure_says_so(self):
        tail = b"\n".join(line for line, _ in self.lines("lichtfeld-out-of-memory.txt")).decode()
        self.assertEqual(splatnode.explain(1, tail, self.adapter),
                         "The GPU ran out of memory. Try a smaller image size or fewer gaussians.")

    def test_a_stopped_run_is_not_out_of_memory(self):
        tail = b"\n".join(line for line, _ in self.lines("lichtfeld-stopped.txt")).decode()
        self.assertNotIn("out of memory", splatnode.explain(-15, tail, self.adapter))

FAKE_LICHTFELD = os.path.join(os.path.dirname(__file__), "fake_lichtfeld.py")
WITH_MASKS = splatnode.REQUIRED_FILES + ("images/a.jpg", "masks/a.jpg.png")


class TestLichtFeld(NodeTestCase):
    """The node with LichtFeld Studio's adapter, against its stand-in (which refuses to run without a terminal)."""

    def start(self):
        self.server = splatnode.make_server("127.0.0.1", 0, self.data, FAKE_LICHTFELD, self.token, kind="lichtfeld")
        self.port = self.server.server_address[1]
        self.server.node.grace = 1
        self.server.node.stall_seconds = 60
        self.worker_deaths = []
        self.server.node.on_worker_death = lambda: self.worker_deaths.append(True)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.stop)

    def result(self, job):
        return self.request("GET", "/jobs/{}/result".format(job["id"]))[1]

    def test_info_names_lichtfeld_and_its_options_kinds(self):
        info = self.request("GET", "/info")[1]
        self.assertEqual((info["trainer_kind"], info["supports"]), ("lichtfeld", {"masks": True, "continue": True, "gpu": True}))
        self.assertEqual(info["options"]["strategy"], {"choices": ["mrnf", "mcmc", "igs+"], "default": None})
        self.assertEqual(info["options"]["exposure_correction"], {"type": "bool", "default": None})
        self.assertEqual(info["options"]["max_gaussians"], {"min": 1000, "max": 50000000, "default": None})
        self.assertNotIn("densify_until", info["options"])

    def test_a_job_trains_in_a_terminal_and_its_exported_model_is_the_result(self):
        job = self.wait(self.create("steps=40")["id"])
        self.assertEqual((job["state"], job["step"], job["progress"], job["trained_steps"]), ("completed", 40, 100, 40), job["error"])
        model = self.result(job)
        self.assertIn(b'"iteration":40,', model)
        args = model.split(b"\nargs ")[1].decode()
        self.assertIn("--headless", args)
        self.assertIn("--export ply --undistort --log-level info -i 40", args)
        self.assertNotIn("--mask-mode", args)
        # Only the result and the log are kept: not its output folder, its project nor its home's logs
        self.assertEqual(self.files(job["id"]), ["job.json", "log.txt", "model.ply"])

    def test_its_log_has_each_progress_redraw_on_a_line_without_colours(self):
        job = self.wait(self.create("steps=30")["id"])
        log = self.request("GET", "/jobs/{}/log".format(job["id"]))[1].decode()
        self.assertNotIn("\x1b", log)
        self.assertNotIn("\r", log)
        lines = [line for line in log.splitlines() if line.startswith("Training [")]
        self.assertEqual([line.split("] ")[2].split(" |")[0] for line in lines[1:]], ["10/30", "20/30", "30/30"])

    def test_options_become_its_flags(self):
        query = "steps=40&max_gaussians=300000&sh_degree=2&strategy=mcmc&exposure_correction=false"
        args = self.result(self.wait(self.create(query)["id"])).split(b"\nargs ")[1].decode()
        self.assertIn("--max-cap 300000 --sh-degree 2 --strategy mcmc --no-exposure-correction", args)
        args = self.result(self.wait(self.create("steps=40&exposure_correction=true")["id"])).split(b"\nargs ")[1].decode()
        self.assertTrue(args.endswith("--exposure-correction"))

    def test_masks_in_the_zip_are_ignored_where_black(self):
        job = self.wait(self.create("steps=20", body=training_zip(WITH_MASKS))["id"])
        self.assertIn(b"--mask-mode ignore", self.result(job))

    def test_info_names_lichtfeld_once_from_its_version(self):
        self.server.node.trainer = os.path.join(os.path.dirname(__file__), "fake_lichtfeld_version.sh")
        self.assertEqual(self.request("GET", "/info")[1]["trainer"], "LichtFeld Studio 06c9a04 (06c9a04)")

    def test_wrong_option_values_are_refused(self):
        for query, message in (("steps=20&strategy=fast", "strategy must be one of mrnf, mcmc, igs+"),
                               ("steps=20&exposure_correction=maybe", "exposure_correction must be true or false"),
                               ("steps=20&densify_until=9000", "Unknown option: densify_until"),
                               ("steps=20&resume_steps=10", "resume_steps is only for a job that continues")):
            response, data = self.request("POST", "/jobs?" + query, body=training_zip())
            self.assertEqual(response.status, 400, query)
            self.assertIn(message, data["error"])
        self.assertEqual(os.listdir(os.path.join(self.data, "jobs")), [])

    def test_continuing_trains_the_steps_after_the_models_from_it_with_init(self):
        model = fixture("lichtfeld-model.ply")
        job = self.wait(self.create("steps=50&resume_steps=30", body=training_zip(resume=model))["id"])
        self.assertEqual((job["state"], job["step"], job["trained_steps"]), ("completed", 50, 50), job["error"])
        args = self.result(job).split(b"\nargs ")[1].decode()
        self.assertIn("-i 20 --init ", args)
        self.assertIn("resume.ply", args)
        for query, message in (("steps=50", "needs resume_steps"), ("steps=30&resume_steps=30", "more than resume_steps")):
            response, data = self.request("POST", "/jobs?" + query, body=training_zip(resume=model))
            self.assertEqual(response.status, 400, query)
            self.assertIn(message, data["error"])

    def test_it_continues_an_opensplat_model_as_it_is_at_the_models_sh_degree(self):
        model = fixture("opensplat-model.ply")
        job = self.wait(self.create("steps=600&resume_steps=500&sh_degree=1", body=training_zip(resume=model))["id"])
        self.assertEqual(job["state"], "completed", job["error"])
        args = self.result(job).split(b"\nargs ")[1].decode()
        self.assertIn("-i 100 --init ", args)
        self.assertIn("--sh-degree 3", args)
        self.assertEqual(self.request("GET", "/info")[1]["continue_from"]["sh_degrees"], [0, 1, 2, 3])

    def test_its_failure_is_named_by_its_last_line_without_colours(self):
        os.environ["FAKE_TRAINER"] = "fail"
        job = self.wait(self.create()["id"])
        self.assertEqual(job["state"], "failed")
        self.assertTrue(job["error"].startswith("The trainer ended with code 1: [02:00:00.000] [error] application.cpp:1170"), job["error"])
        self.assertIn("Failed to load training data", job["error"])

    def test_running_out_of_gpu_memory_says_so(self):
        os.environ["FAKE_TRAINER"] = "oom"
        job = self.wait(self.create()["id"])
        self.assertEqual(job["error"], "The GPU ran out of memory. Try a smaller image size or fewer gaussians.")

    def test_exiting_without_a_model_fails_the_job(self):
        os.environ["FAKE_TRAINER"] = "nomodel"
        job = self.wait(self.create()["id"])
        self.assertEqual((job["state"], job["error"]), ("failed", "LichtFeld Studio exited without writing a model"))

    def test_a_terminal_that_cannot_be_opened_fails_the_job_and_the_node_goes_on(self):
        with mock.patch.object(splatnode.pty, "openpty", side_effect=OSError(24, "Too many open files")):
            job = self.wait(self.create()["id"])
        self.assertEqual((job["state"], job["error"]), ("failed", "The splat node could not open a terminal for the trainer: [Errno 24] Too many open files"))
        self.assertEqual(self.wait(self.create()["id"])["state"], "completed")

    def test_it_is_stopped_when_it_goes_silent_in_its_terminal(self):
        os.environ["FAKE_TRAINER"] = "silent"
        self.server.node.stall_seconds = 2
        job = self.wait(self.create()["id"])
        self.assertEqual(job["state"], "failed")
        self.assertIn("printed nothing for", job["error"])

    def test_a_cancel_stops_it_in_its_terminal(self):
        os.environ["FAKE_TRAINER"] = "slow"
        job = self.create("steps=40")
        self.wait_for_a_step(job["id"])
        self.request("POST", "/jobs/{}/cancel".format(job["id"]))
        self.assertEqual(self.wait(job["id"])["state"], "canceled")


class TestInstallPicksTheImageForTheGpu(unittest.TestCase):
    """splatnode.sh install reads the GPU's compute capability (this machine's nvidia-smi, else the container's) and
    picks OpenSplat's legacy image below 7.5. Stand-ins for docker and nvidia-smi come first on PATH; docker's records
    each call and answers as a GPU of FAKE_CONTAINER_CAP would (an image's settings: FAKE_IMAGE_ENV; FAKE_OLD_DRIVER:
    the NVIDIA Container Toolkit's refusal of a driver too old for the image), then fails at the next step (starting
    the node), so no install goes further."""

    SCRIPT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "splatnode.sh")
    DOCKER = """#!/bin/sh
echo "$*" >> "$FAKE_LOG"
case "$*" in
    info|"compose version"|"pull "*|"image rm "*|"compose "*" ps"*) exit 0 ;;
    *"--entrypoint nvidia-smi"*" -L")
        if [ -n "$FAKE_OLD_DRIVER" ]; then
            echo "docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: error running prestart hook #0: exit status 1, stdout: , stderr: Auto-detected mode as 'legacy'" >&2
            echo "nvidia-container-cli: requirement error: unsatisfied condition: cuda>=12.6, please update your driver to a newer version, or use an earlier cuda container: unknown" >&2
            exit 125
        fi
        echo "GPU 0: NVIDIA GeForce GTX 1080"; exit 0 ;;
    *"Config.Env"*) printf '%b' "$FAKE_IMAGE_ENV"; exit 0 ;;
    *"--entrypoint nvidia-smi"*"--query-gpu=compute_cap"*) [ -n "$FAKE_CONTAINER_CAP" ] && echo "$FAKE_CONTAINER_CAP"; exit 0 ;;
esac
exit 1
"""
    # Asked for the compute capability, FAKE_HOST_CAP (one a line, a GPU each); for each GPU's index, compute
    # capability and name, FAKE_HOST_GPUS; with no arguments, its header (the driver's CUDA version,
    # FAKE_HOST_CUDA: 13.0 unless set, none when "-"), as the real one prints it
    NVIDIA_SMI = """#!/bin/sh
echo "nvidia-smi $*" >> "$FAKE_LOG"
[ -n "$FAKE_HOST_CAP" ] || { echo "NVIDIA-SMI has failed" >&2; exit 9; }
case "$*" in *index,compute_cap,name*) printf '%b' "$FAKE_HOST_GPUS"; exit 0 ;; esac
if [ -z "$*" ]; then
    cuda="${FAKE_HOST_CUDA:-13.0}"
    [ "$cuda" = - ] && cuda="" || cuda="CUDA Version: $cuda"
    echo "| NVIDIA-SMI 580.159.06             Driver Version: 582.66         $cuda     |"
    exit 0
fi
echo "$FAKE_HOST_CAP"
"""

    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp)
        bin_dir = os.path.join(self.tmp, "bin")
        os.mkdir(bin_dir)
        for name, body in (("docker", self.DOCKER), ("nvidia-smi", self.NVIDIA_SMI)):
            path = os.path.join(bin_dir, name)
            with open(path, "w") as f:
                f.write(body)
            os.chmod(path, 0o755)
        self.log = os.path.join(self.tmp, "calls")
        open(self.log, "w").close()
        self.env = {"PATH": bin_dir + os.pathsep + os.environ["PATH"], "HOME": self.tmp, "FAKE_LOG": self.log,
                    "SPLATNODE_DIR": os.path.join(self.tmp, "node"), "SPLATNODE_PROJECT": "splatnode-test"}

    def install(self, *args, host_cap="", container_cap="", **extra):
        env = dict(self.env, FAKE_HOST_CAP=host_cap, FAKE_CONTAINER_CAP=container_cap, **extra)
        done = subprocess.run(["bash", self.SCRIPT, "install", "--standalone", *args], check=False, env=env, stdin=subprocess.DEVNULL,
                              capture_output=True, text=True, timeout=60)
        with open(self.log) as f:
            calls = f.read().splitlines()
        # Nothing but the stand-ins ran: every docker and nvidia-smi call is in their log, and none wrote files
        self.assertFalse(os.path.exists(self.env["SPLATNODE_DIR"]))
        return done.returncode, done.stdout + done.stderr, calls

    def docker_runs(self, calls):
        return [c for c in calls if " run " in f" {c} "]

    def test_a_gtx_10_gets_the_legacy_image_without_being_asked(self):
        _, said, calls = self.install(host_cap="6.1", container_cap="6.1")
        self.assertIn("installing the legacy node", said)
        self.assertTrue(any("splatme-node-legacy:latest" in c for c in calls), calls)
        self.assertFalse(any("splatme-node:latest" in c for c in calls), calls)

    def test_a_newer_gpu_gets_the_standard_image(self):
        _, said, calls = self.install(host_cap="8.6", container_cap="8.6")
        self.assertNotIn("legacy", said)
        self.assertTrue(any("splatme-node:latest" in c for c in calls), calls)

    def test_lichtfeld_on_a_gtx_10_is_refused_before_anything_is_downloaded(self):
        code, said, calls = self.install("--trainer", "lichtfeld", host_cap="6.1")
        self.assertNotEqual(code, 0)
        self.assertIn("--trainer opensplat-legacy", said)
        self.assertEqual([c for c in calls if not c.startswith("nvidia-smi")], [])

    def test_the_standard_image_asked_for_on_a_gtx_10_is_refused_before_downloading(self):
        code, said, calls = self.install("--trainer", "opensplat", host_cap="6.1")
        self.assertNotEqual(code, 0)
        self.assertIn("needs the legacy node", said)
        self.assertEqual([c for c in calls if not c.startswith("nvidia-smi")], [])

    def test_the_legacy_image_asked_for_on_a_newer_gpu_is_refused(self):
        code, said, _ = self.install("--trainer", "opensplat-legacy", host_cap="12.0")
        self.assertNotEqual(code, 0)
        self.assertIn("needs --trainer opensplat", said)

    def test_a_gpu_older_than_the_gtx_10_is_refused(self):
        code, said, _ = self.install(host_cap="5.2")
        self.assertNotEqual(code, 0)
        self.assertIn("older than the GTX 10 series", said)

    def test_without_nvidia_smi_here_the_containers_reading_refuses_an_image_that_cannot_run(self):
        code, said, calls = self.install("--trainer", "opensplat", host_cap="", container_cap="6.1")
        self.assertNotEqual(code, 0)
        self.assertIn("--trainer opensplat-legacy", said)
        self.assertTrue(any("--query-gpu=compute_cap" in c and c.startswith("run ") for c in calls), calls)
        self.assertIn("image rm ghcr.io/winuxnomacs/splatme-node:latest", calls)  # the image it downloaded is deleted

    def test_without_nvidia_smi_here_a_gtx_10_is_given_the_legacy_image_after_the_standard_one(self):
        # Found on a GTX 1080 (2026-12-02): it was refused, the standard image deleted, and a run again asked for
        _, said, calls = self.install(host_cap="", container_cap="6.1")
        self.assertIn("installing the legacy node instead", said)
        self.assertNotIn("needs the legacy node", said)
        pulls = [c for c in calls if c.startswith(("pull ", "image rm "))]
        self.assertEqual(pulls, ["pull ghcr.io/winuxnomacs/splatme-node:latest", "image rm ghcr.io/winuxnomacs/splatme-node:latest",
                                 "pull ghcr.io/winuxnomacs/splatme-node-legacy:latest"])
        self.assertTrue(any(c.startswith("compose ") and c.endswith(" up -d") for c in calls), calls)  # past the GPU check

    def test_a_local_legacy_image_without_nvidia_smi_here_is_installed_as_what_it_carries(self):
        # Found on a GTX 1080 (2026-12-02): SPLATNODE_IMAGE=splatme-node-legacy:dev was refused as "needs the legacy node"
        _, said, calls = self.install(host_cap="", container_cap="6.1", SPLATNODE_IMAGE="splatme-node-legacy:dev",
                                      FAKE_IMAGE_ENV="SPLATNODE_TRAINER_KIND=opensplat\\nSPLATNODE_VARIANT=legacy\\n")
        self.assertNotIn("needs the legacy node", said)
        self.assertTrue(any(c.startswith("compose ") and c.endswith(" up -d") for c in calls), calls)

    def test_a_local_standard_image_named_for_a_gtx_10_is_refused(self):
        code, said, _ = self.install(host_cap="6.1", SPLATNODE_IMAGE="splatme-node:dev",
                                     FAKE_IMAGE_ENV="SPLATNODE_TRAINER_KIND=opensplat\\nSPLATNODE_VARIANT=\\n")
        self.assertNotEqual(code, 0)
        self.assertIn("needs the legacy node", said)

    def test_a_driver_too_old_for_the_image_is_named_as_such(self):
        code, said, _ = self.install(host_cap="6.1", FAKE_OLD_DRIVER="1")
        self.assertNotEqual(code, 0)
        self.assertIn("NVIDIA driver is too old for the node's image, which needs CUDA 12.6", said)
        self.assertNotIn("Container Toolkit: https", said)

    def test_a_driver_too_old_for_the_legacy_image_is_refused_before_downloading(self):
        code, said, calls = self.install(host_cap="6.1", FAKE_HOST_CUDA="12.4")
        self.assertNotEqual(code, 0)
        self.assertIn("runs CUDA up to 12.4, and the node's image needs CUDA 12.6", said)
        self.assertFalse(any(c.startswith(("pull ", "run ")) for c in calls), calls)

    def test_the_standard_image_needs_a_newer_driver_than_the_legacy_one(self):
        code, said, calls = self.install(host_cap="8.6", FAKE_HOST_CUDA="12.7")
        self.assertNotEqual(code, 0)
        self.assertIn("needs CUDA 12.8", said)
        _, said, calls = self.install(host_cap="6.1", FAKE_HOST_CUDA="12.7")
        self.assertNotIn("CUDA up to", said)
        self.assertIn("pull ghcr.io/winuxnomacs/splatme-node-legacy:latest", calls)

    def test_a_driver_for_a_later_cuda_minor_is_not_taken_for_an_older_one(self):
        _, said, _ = self.install(host_cap="8.6", FAKE_HOST_CUDA="12.10")
        self.assertNotIn("CUDA up to", said)

    def test_a_local_image_needs_the_cuda_it_says(self):
        code, said, _ = self.install(host_cap="6.1", FAKE_HOST_CUDA="12.6", SPLATNODE_IMAGE="splatme-node-legacy:dev",
                                     FAKE_IMAGE_ENV="NVIDIA_REQUIRE_CUDA=cuda>=12.9 brand=tesla,driver>=470\\n")
        self.assertNotEqual(code, 0)
        self.assertIn("needs CUDA 12.9", said)

    def test_a_driver_that_does_not_say_its_cuda_lets_the_install_go_on(self):
        _, said, calls = self.install(host_cap="6.1", FAKE_HOST_CUDA="-")
        self.assertNotIn("CUDA up to", said)
        self.assertIn("pull ghcr.io/winuxnomacs/splatme-node-legacy:latest", calls)

    def test_beside_a_gtx_10_a_newer_gpu_gets_the_standard_image(self):
        _, said, calls = self.install(host_cap="6.1\n8.6")
        self.assertNotIn("legacy node", said)
        self.assertIn("pull ghcr.io/winuxnomacs/splatme-node:latest", calls)

    def test_a_trainer_asked_for_is_taken_when_one_of_the_gpus_runs_it(self):
        for trainer, image in (("opensplat-legacy", "splatme-node-legacy"), ("lichtfeld", "splatme-node-lichtfeld")):
            _, said, calls = self.install("--trainer", trainer, host_cap="8.6\n6.1")
            self.assertNotIn("needs", said)
            self.assertIn(f"pull ghcr.io/winuxnomacs/{image}:latest", calls)

    def test_a_trainer_no_gpu_runs_is_still_refused(self):
        code, said, _ = self.install("--trainer", "lichtfeld", host_cap="6.1\n6.1")
        self.assertNotEqual(code, 0)
        self.assertIn("LichtFeld Studio needs a GTX 16", said)

    def test_without_any_reading_the_install_goes_on_with_the_standard_image(self):
        _, said, _ = self.install(host_cap="", container_cap="")
        self.assertIn("GTX 1080", said)  # past the GPU check, to the next step
        self.assertNotIn("compute capability", said)


class TestAnInterruptedInstallIsUndone(unittest.TestCase):
    """Ctrl+C, a closed terminal or a TERM while splatnode.sh install waits for the node to answer: undone, as a failed
    install is, so that it can be run again. Every program it would reach the machine with is a stand-in."""

    DOCKER = """#!/bin/sh
echo "$*" >> "$FAKE_LOG"
case "$*" in *"volume inspect"*|*"network"*) exit 1 ;; *compute_cap*) echo 8.6 ;; *" -L") echo "GPU 0: a GPU" ;; esac
exit 0
"""

    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp)
        self.log = os.path.join(self.tmp, "calls")
        bin_dir = os.path.join(self.tmp, "bin")
        os.mkdir(bin_dir)
        for name, body in (("docker", self.DOCKER), ("nvidia-smi", "#!/bin/sh\nexit 9\n"),
                           ("curl", '#!/bin/sh\necho curl >> "$FAKE_LOG"\nexit 7\n')):  # the node never answers
            with open(os.path.join(bin_dir, name), "w") as f:
                f.write(body)
            os.chmod(os.path.join(bin_dir, name), 0o755)
        self.dir = os.path.join(self.tmp, "node")
        self.env = {"PATH": bin_dir + os.pathsep + os.environ["PATH"], "HOME": self.tmp, "FAKE_LOG": self.log,
                    "SPLATNODE_DIR": self.dir, "SPLATNODE_PROJECT": "splatnode-test"}

    def calls(self):
        if not os.path.exists(self.log):
            return []
        with open(self.log) as f:
            return f.read().splitlines()

    def test_the_folder_and_the_node_are_gone_after_each_way_to_stop_it(self):
        for number in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
            with self.subTest(number.name):
                if os.path.exists(self.log):
                    os.remove(self.log)
                process = subprocess.Popen(
                    ["bash", TestInstallPicksTheImageForTheGpu.SCRIPT, "install", "--standalone"], env=self.env,
                    stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, start_new_session=True,
                )  # fmt: skip
                deadline = time.time() + 30
                while "curl" not in self.calls() and process.poll() is None and time.time() < deadline:
                    time.sleep(0.05)
                self.assertTrue(os.path.exists(os.path.join(self.dir, ".env")))
                os.killpg(process.pid, number)  # as a terminal does: the script and what it runs
                said, _ = process.communicate(timeout=30)
                self.assertEqual(process.returncode, 130, said)
                self.assertIn("The install did not finish: it was undone.", said)
                self.assertFalse(os.path.exists(self.dir))
                self.assertTrue(any(c.startswith("compose ") and c.endswith(" down -v") for c in self.calls()), self.calls())


class TestTheAddressPrinted(unittest.TestCase):
    """status gives an address WebODM can use: this machine's, or 127.0.0.1 for a node kept on it (SPLATNODE_BIND)."""

    def address(self, bind):
        with tempfile.TemporaryDirectory() as tmp:
            for name, body in (("docker", "exit 0"), ("curl", "exit 7"), ("nvidia-smi", "exit 9"),
                               ("ip", 'echo "1.1.1.1 via 192.0.2.1 dev eth0 src 192.0.2.7 uid 1000"')):  # fmt: skip
                with open(os.path.join(tmp, name), "w") as f:
                    f.write("#!/bin/sh\n" + body + "\n")
                os.chmod(os.path.join(tmp, name), 0o755)
            folder = os.path.join(tmp, "node")
            os.mkdir(folder)
            open(os.path.join(folder, "compose.yml"), "w").close()
            with open(os.path.join(folder, ".env"), "w") as f:
                f.write(f"SPLATNODE_PORT=3100\nSPLATNODE_TOKEN=test\nSPLATNODE_BIND={bind}\nSPLATNODE_WEBODM_NETWORK=\n")
            done = subprocess.run(
                ["bash", TestInstallPicksTheImageForTheGpu.SCRIPT, "status"], check=False, stdin=subprocess.DEVNULL, text=True,
                env={"PATH": tmp + os.pathsep + os.environ["PATH"], "HOME": tmp, "SPLATNODE_DIR": folder,
                     "SPLATNODE_PROJECT": "splatnode-test"}, capture_output=True, timeout=30,
            )  # fmt: skip
        return next((line.strip() for line in done.stdout.splitlines() if "Address:" in line), done.stdout + done.stderr)

    def test_a_node_on_every_address_gives_this_machines(self):
        self.assertEqual(self.address(""), "Address: http://192.0.2.7:3100")

    def test_a_node_kept_on_this_machine_says_so(self):
        self.assertRegex(self.address("127.0.0.1:"), r"^Address: http://127\.0\.0\.1:3100 \(from this machine only")


class TestUpgradeMovesToTheImageTheGpuNeeds(unittest.TestCase):
    """splatnode.sh upgrade moves an OpenSplat node to the other OpenSplat image when its GPU needs it: a GTX 10 given
    the standard image by an install from before the legacy node, or a GPU changed since. The same stand-ins; the node
    never starts (compose up fails), so what is checked is what it downloads and the .env it writes."""

    SCRIPT, DOCKER, NVIDIA_SMI = (getattr(TestInstallPicksTheImageForTheGpu, n) for n in ("SCRIPT", "DOCKER", "NVIDIA_SMI"))
    setUp = TestInstallPicksTheImageForTheGpu.setUp

    def upgrade(self, image, kind, host_cap, cuda="", command="upgrade"):
        folder = self.env["SPLATNODE_DIR"]
        os.makedirs(folder)
        with open(os.path.join(folder, "compose.yml"), "w") as f:
            f.write("services: {}\n")
        with open(os.path.join(folder, ".env"), "w") as f:
            f.write(f"SPLATNODE_IMAGE={image}\nSPLATNODE_TRAINER_KIND={kind}\nSPLATNODE_TOKEN=t\nSPLATNODE_PORT=1\n")
        env = dict(self.env, FAKE_HOST_CAP=host_cap, FAKE_CONTAINER_CAP="", FAKE_HOST_CUDA=cuda)
        done = subprocess.run(["bash", self.SCRIPT, command], check=False, env=env, stdin=subprocess.DEVNULL,
                              capture_output=True, text=True, timeout=60)
        with open(self.log) as f:
            calls = f.read().splitlines()
        with open(os.path.join(folder, ".env")) as f:
            written = dict(line.split("=", 1) for line in f.read().splitlines() if "=" in line and not line.startswith("#"))
        return done.stdout + done.stderr, calls, written

    def test_a_gtx_10_on_the_standard_image_moves_to_the_legacy_one(self):
        said, calls, written = self.upgrade("ghcr.io/winuxnomacs/splatme-node:latest", "opensplat", "6.1")
        self.assertIn("needs the legacy node: the node moves to it", said)
        self.assertIn("pull ghcr.io/winuxnomacs/splatme-node-legacy:latest", calls)
        self.assertEqual((written["SPLATNODE_IMAGE"], written["SPLATNODE_TRAINER_KIND"], written["SPLATNODE_TOKEN"]),
                         ("ghcr.io/winuxnomacs/splatme-node-legacy:latest", "opensplat-legacy", "t"))

    def test_a_legacy_node_on_a_newer_gpu_moves_to_the_standard_image(self):
        said, calls, written = self.upgrade("ghcr.io/winuxnomacs/splatme-node-legacy:latest", "opensplat-legacy", "12.0")
        self.assertIn("too new for the legacy node", said)
        self.assertIn("pull ghcr.io/winuxnomacs/splatme-node:latest", calls)
        self.assertEqual(written["SPLATNODE_TRAINER_KIND"], "opensplat")

    def test_a_node_on_the_image_its_gpu_needs_stays_on_it(self):
        said, calls, written = self.upgrade("ghcr.io/winuxnomacs/splatme-node-legacy:latest", "opensplat-legacy", "6.1")
        self.assertNotIn("moves", said)
        self.assertFalse(any(c.startswith("pull ") for c in calls), calls)  # compose pull, as before
        self.assertEqual(written["SPLATNODE_IMAGE"], "ghcr.io/winuxnomacs/splatme-node-legacy:latest")

    def test_an_image_pinned_to_a_version_is_not_moved_but_said(self):
        said, _, written = self.upgrade("ghcr.io/winuxnomacs/splatme-node:0.3.0", "opensplat", "6.1")
        self.assertIn("does not run on this GPU", said)
        self.assertEqual(written["SPLATNODE_IMAGE"], "ghcr.io/winuxnomacs/splatme-node:0.3.0")

    def test_a_driver_too_old_for_the_image_it_moves_to_changes_nothing(self):
        said, calls, written = self.upgrade("ghcr.io/winuxnomacs/splatme-node:latest", "opensplat", "6.1", cuda="12.4")
        self.assertIn("needs CUDA 12.6", said)
        self.assertFalse(any(c.startswith(("pull ", "compose -p")) for c in calls), calls)
        self.assertEqual(written["SPLATNODE_IMAGE"], "ghcr.io/winuxnomacs/splatme-node:latest")

    def test_a_standard_node_beside_a_gtx_10_stays_standard(self):
        said, _, written = self.upgrade("ghcr.io/winuxnomacs/splatme-node:latest", "opensplat", "6.1\n8.6")
        self.assertNotIn("moves", said)
        self.assertEqual(written["SPLATNODE_TRAINER_KIND"], "opensplat")

    def test_lichtfeld_on_a_gtx_10_is_told_to_reinstall(self):
        said, _, written = self.upgrade("ghcr.io/winuxnomacs/splatme-node-lichtfeld:latest", "lichtfeld", "6.1")
        self.assertIn("LichtFeld Studio does not run on this GPU", said)
        self.assertEqual(written["SPLATNODE_TRAINER_KIND"], "lichtfeld")


class TestStatusSaysWhenTheImageDoesNotRunOnTheGpu(unittest.TestCase):
    """splatnode.sh status names what to do when the node's image does not run on this GPU: upgrade for a published
    OpenSplat image (which moves it), a new install otherwise. The same stand-ins; the node does not answer."""

    SCRIPT, DOCKER, NVIDIA_SMI = (getattr(TestInstallPicksTheImageForTheGpu, n) for n in ("SCRIPT", "DOCKER", "NVIDIA_SMI"))
    setUp = TestInstallPicksTheImageForTheGpu.setUp

    def status(self, image, kind, host_cap):
        return TestUpgradeMovesToTheImageTheGpuNeeds.upgrade(self, image, kind, host_cap, command="status")[0]

    def test_a_gtx_10_on_the_standard_image_is_told_to_upgrade(self):
        said = self.status("ghcr.io/winuxnomacs/splatme-node:latest", "opensplat", "6.1")
        self.assertIn("This GPU (compute capability 6.1) can't run this node's image", said)
        self.assertIn("splatnode.sh upgrade moves it to the legacy node", said)

    def test_a_legacy_node_on_a_newer_gpu_is_told_to_upgrade(self):
        said = self.status("ghcr.io/winuxnomacs/splatme-node-legacy:latest", "opensplat-legacy", "8.9")
        self.assertIn("upgrade moves it to the standard one", said)

    def test_a_node_on_the_image_its_gpu_needs_says_nothing_of_it(self):
        for image, kind, cap in (("ghcr.io/winuxnomacs/splatme-node-legacy:latest", "opensplat-legacy", "6.1"),
                                 ("ghcr.io/winuxnomacs/splatme-node:latest", "opensplat", "12.0")):
            said = self.status(image, kind, cap)
            self.assertNotIn("compute capability", said)
            shutil.rmtree(self.env["SPLATNODE_DIR"])

    def test_a_legacy_node_beside_a_newer_gpu_says_nothing_of_it(self):
        said = self.status("ghcr.io/winuxnomacs/splatme-node-legacy:latest", "opensplat-legacy", "8.6\n6.1")
        self.assertNotIn("compute capability", said)

    def test_an_image_pinned_to_a_version_is_told_to_reinstall(self):
        said = self.status("ghcr.io/winuxnomacs/splatme-node:0.3.0", "opensplat", "6.1")
        self.assertIn("does not run on this GPU (compute capability 6.1): uninstall it, then install again", said)

    def test_lichtfeld_on_a_gtx_10_is_told_to_reinstall(self):
        said = self.status("ghcr.io/winuxnomacs/splatme-node-lichtfeld:latest", "lichtfeld", "6.1")
        self.assertIn("LichtFeld Studio does not run on this GPU", said)


class TestTheDriverCheckMatchesTheImages(unittest.TestCase):
    """The CUDA version splatnode.sh asks of the driver for each published image is what that image is built on."""

    def test_each_trainers_cuda_is_its_base_images(self):
        node = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        texts = {}
        for name in ("splatnode.sh", "legacy.args", "Dockerfile", "lichtfeld.Dockerfile"):
            with open(os.path.join(node, name)) as f:
                texts[name] = f.read()

        def base(name):
            return re.search(r"BASE_IMAGE=nvidia/cuda:(\d+\.\d+)\.", texts[name]).group(1)

        script = re.search(r"case \"\$2\" in opensplat-legacy\) echo ([\d.]+) ;; \*\) echo ([\d.]+) ;;", texts["splatnode.sh"])
        self.assertEqual(script.group(1), base("legacy.args"))
        self.assertEqual(script.group(2), base("Dockerfile"))
        lichtfeld = re.findall(r"^FROM nvidia/cuda:(\d+\.\d+)\.\d+-base", texts["lichtfeld.Dockerfile"], re.MULTILINE)
        self.assertEqual(lichtfeld, [script.group(2)])



class TestComposeLegacyMatchesItsArgs(unittest.TestCase):
    """node/compose.legacy.yml (the legacy node without splatnode.sh, on top of compose.yml) builds with the arguments
    of node/legacy.args, which the release workflow builds the published image from, and names that image."""

    def test_its_build_arguments_are_legacy_args_and_its_image_the_legacy_one(self):
        node = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        with open(os.path.join(node, "legacy.args")) as f:
            wanted = dict(line.split("=", 1) for line in f.read().splitlines() if line and not line.startswith("#"))
        with open(os.path.join(node, "compose.legacy.yml")) as f:
            text = f.read()
        args = text.split("      args:\n", 1)[1]
        found = dict(re.findall(r'^        ([A-Z0-9_]+): "([^"]*)"$', args, re.MULTILINE))
        self.assertEqual(found, wanted)
        self.assertIn("    image: ghcr.io/winuxnomacs/splatme-node-legacy:${SPLATNODE_VERSION:-latest}\n", text)


class TestInstallOnSeveralGpus(unittest.TestCase):
    """An install run to its end with the stand-ins (and a curl that answers as the node): the compose file gives the
    node every GPU, and on a machine of mixed GPUs the install names the node the others need."""

    SCRIPT, DOCKER, NVIDIA_SMI = (getattr(TestInstallPicksTheImageForTheGpu, n) for n in ("SCRIPT", "DOCKER", "NVIDIA_SMI"))
    CURL = """#!/bin/sh
cat > /dev/null
echo '{"version": "0.3.1", "trainer": "OpenSplat 1.2.2"}'
"""

    def setUp(self):
        TestInstallPicksTheImageForTheGpu.setUp(self)
        path = os.path.join(self.tmp, "bin", "curl")
        with open(path, "w") as f:
            f.write(self.CURL)
        os.chmod(path, 0o755)
        # compose up succeeds: the docker stand-in answers it
        with open(os.path.join(self.tmp, "bin", "docker")) as f:
            body = f.read()
        with open(os.path.join(self.tmp, "bin", "docker"), "w") as f:
            f.write(body.replace('case "$*" in\n', 'case "$*" in\n    "compose "*" up -d") exit 0 ;;\n', 1))

    def install(self, *args, caps, gpus):
        env = dict(self.env, FAKE_HOST_CAP=caps, FAKE_CONTAINER_CAP="", FAKE_HOST_GPUS=gpus)
        done = subprocess.run(["bash", self.SCRIPT, "install", "--standalone", *args], check=False, env=env,
                              stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=60)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        with open(os.path.join(self.env["SPLATNODE_DIR"], "compose.yml")) as f:
            return done.stdout + done.stderr, f.read()

    def test_the_node_gets_every_gpu(self):
        _, compose = self.install(caps="8.6", gpus="0, 8.6, NVIDIA GeForce RTX 3060\\n")
        self.assertIn("count: all", compose)

    def test_beside_a_newer_gpu_the_gtx_10_is_named_with_the_legacy_node_to_install(self):
        said, _ = self.install(caps="6.1\n8.6", gpus="0, 6.1, NVIDIA GeForce GTX 1080\\n1, 8.6, NVIDIA GeForce RTX 3060\\n")
        self.assertIn("This node does not train on GPU 0 (NVIDIA GeForce GTX 1080): the legacy node does.", said)
        self.assertIn("install --name legacy --trainer opensplat-legacy", said)

    def test_the_legacy_node_names_the_newer_gpu_with_the_standard_node(self):
        said, _ = self.install("--trainer", "opensplat-legacy", caps="6.1\n8.6",
                               gpus="0, 6.1, NVIDIA GeForce GTX 1080\\n1, 8.6, NVIDIA GeForce RTX 3060\\n")
        self.assertIn("does not train on GPU 1 (NVIDIA GeForce RTX 3060): the standard node does.", said)

    def test_gpus_of_one_kind_need_no_other_node(self):
        said, _ = self.install(caps="8.6\n8.9", gpus="0, 8.6, NVIDIA GeForce RTX 3060\\n1, 8.9, NVIDIA GeForce RTX 4070\\n")
        self.assertNotIn("does not train on", said)

    def test_a_real_reading_of_the_gpus_names_the_one_this_node_does_not_train_on(self):
        gtx = "1, 6.1, NVIDIA GeForce GTX 1080\\n"
        said, _ = self.install(caps="12.0\n6.1", gpus=fixture("nvidia-smi-index-compute-cap-name.txt").decode() + gtx)
        self.assertIn("This node does not train on GPU 1 (NVIDIA GeForce GTX 1080): the legacy node does.", said)
        self.assertNotIn("RTX 5060", said)

    def test_gpus_another_installed_node_trains_on_are_not_proposed_again(self):
        gpus = "0, 6.1, NVIDIA GeForce GTX 1080\\n1, 8.6, NVIDIA GeForce RTX 3060\\n"
        other = os.path.join(self.tmp, "splatnode-legacy")
        os.makedirs(other)
        with open(os.path.join(other, ".env"), "w") as f:
            f.write("SPLATNODE_IMAGE=ghcr.io/winuxnomacs/splatme-node-legacy:latest\nSPLATNODE_TRAINER_KIND=opensplat-legacy\n"
                    "SPLATNODE_PORT=3150\n")
        said, _ = self.install(caps="6.1\n8.6", gpus=gpus)
        self.assertNotIn("does not train on", said)
        shutil.rmtree(self.env["SPLATNODE_DIR"])
        with open(os.path.join(other, ".env"), "w") as f:  # a node of another trainer does not train on them
            f.write("SPLATNODE_IMAGE=ghcr.io/winuxnomacs/splatme-node-lichtfeld:latest\nSPLATNODE_TRAINER_KIND=lichtfeld\n"
                    "SPLATNODE_PORT=3150\n")
        said, _ = self.install(caps="6.1\n8.6", gpus=gpus)
        self.assertIn("This node does not train on GPU 0 (NVIDIA GeForce GTX 1080): the legacy node does.", said)


class TestTheScriptReadsTheRealNvidiaSmi(unittest.TestCase):
    """splatnode.sh's readings of nvidia-smi against its real answers (nvidia-smi-*.txt, captured on an RTX 5060
    Laptop GPU, driver 615.83 under WSL, 2026-12-02): a stand-in prints them for the queries the script runs, the
    header's CUDA version set by FAKE_HOST_CUDA."""

    SCRIPT, DOCKER = TestInstallPicksTheImageForTheGpu.SCRIPT, TestInstallPicksTheImageForTheGpu.DOCKER
    NVIDIA_SMI = """#!/bin/sh
echo "nvidia-smi $*" >> "$FAKE_LOG"
case "$*" in
    "--query-gpu=compute_cap --format=csv,noheader") cat "$SAMPLES/nvidia-smi-compute-cap.txt" ;;
    "--query-gpu=index,compute_cap,name --format=csv,noheader") cat "$SAMPLES/nvidia-smi-index-compute-cap-name.txt" ;;
    "") sed "s/CUDA UMD Version: 13.4/CUDA UMD Version: ${FAKE_HOST_CUDA:-13.4}/" "$SAMPLES/nvidia-smi.txt" ;;
    *) echo "nvidia-smi: not a query the samples hold: $*" >&2; exit 9 ;;
esac
"""

    def setUp(self):
        TestInstallPicksTheImageForTheGpu.setUp(self)
        self.env["SAMPLES"] = os.path.dirname(os.path.abspath(__file__))

    def install(self, *args, **extra):
        env = dict(self.env, **extra)
        done = subprocess.run(["bash", self.SCRIPT, "install", "--standalone", *args], check=False, env=env,
                              stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=60)
        with open(self.log) as f:
            calls = f.read().splitlines()
        self.assertFalse(os.path.exists(self.env["SPLATNODE_DIR"]))
        self.assertFalse([c for c in calls if "not a query" in c])
        return done.returncode, done.stdout + done.stderr, calls

    def test_the_drivers_cuda_is_read_from_the_real_header(self):
        self.assertIn("CUDA UMD Version: 13.4", fixture("nvidia-smi.txt").decode())
        code, said, calls = self.install(FAKE_HOST_CUDA="12.7")
        self.assertNotEqual(code, 0)
        self.assertIn("runs CUDA up to 12.7, and the node's image needs CUDA 12.8", said)
        self.assertFalse(any(c.startswith(("pull ", "run ")) for c in calls), calls)
        _, said, calls = self.install()  # the driver as it is runs the image
        self.assertNotIn("CUDA up to", said)
        self.assertIn("pull ghcr.io/winuxnomacs/splatme-node:latest", calls)

    def test_the_gpus_compute_capability_is_read_from_the_real_answer(self):
        code, said, _ = self.install("--trainer", "opensplat-legacy")
        self.assertNotEqual(code, 0)
        self.assertIn("this one (compute capability 12.0) needs --trainer opensplat", said)


class TestAFailedUpgradeIsFinishedByTheNext(unittest.TestCase):
    """An upgrade whose new image does not start (compose up fails, .env already naming it) says so and how to retry,
    and the next upgrade, once the node starts, still deletes the image the node ran before. The stand-ins as above;
    docker gives each image an ID made from its name, and compose up succeeds once FAKE_UP_OK exists."""

    SCRIPT, NVIDIA_SMI = TestInstallPicksTheImageForTheGpu.SCRIPT, TestInstallPicksTheImageForTheGpu.NVIDIA_SMI
    DOCKER = TestInstallPicksTheImageForTheGpu.DOCKER.replace('case "$*" in\n', """case "$*" in
    "compose "*" up -d") [ -f "$FAKE_UP_OK" ] && exit 0; echo "Error response from daemon: no such device" >&2; exit 1 ;;
    "compose "*" pull") exit 0 ;;
    "image inspect -f {{.Id}} "*) for a; do last="$a"; done; echo "id-${last##*/}"; exit 0 ;;
""", 1)
    CURL = TestInstallOnSeveralGpus.CURL

    def setUp(self):
        TestInstallPicksTheImageForTheGpu.setUp(self)
        path = os.path.join(self.tmp, "bin", "curl")
        with open(path, "w") as f:
            f.write(self.CURL)
        os.chmod(path, 0o755)
        self.up_ok = os.path.join(self.tmp, "up-ok")
        folder = self.env["SPLATNODE_DIR"]
        os.makedirs(folder)
        with open(os.path.join(folder, "compose.yml"), "w") as f:
            f.write("services: {}\n")
        with open(os.path.join(folder, ".env"), "w") as f:
            f.write("SPLATNODE_IMAGE=ghcr.io/winuxnomacs/splatme-node:latest\nSPLATNODE_TRAINER_KIND=opensplat\n"
                    "SPLATNODE_TOKEN=t\nSPLATNODE_PORT=1\n")

    def upgrade(self):
        env = dict(self.env, FAKE_HOST_CAP="6.1", FAKE_CONTAINER_CAP="", FAKE_UP_OK=self.up_ok)
        done = subprocess.run(["bash", self.SCRIPT, "upgrade"], check=False, env=env, stdin=subprocess.DEVNULL,
                              capture_output=True, text=True, timeout=60)
        with open(self.log) as f:
            calls = f.read().splitlines()
        with open(os.path.join(self.env["SPLATNODE_DIR"], ".env")) as f:
            written = dict(line.split("=", 1) for line in f.read().splitlines() if "=" in line and not line.startswith("#"))
        return done.returncode, done.stdout + done.stderr, calls, written

    def test_a_move_whose_new_image_does_not_start_is_finished_by_the_next_upgrade(self):
        code, said, calls, written = self.upgrade()  # a GTX 10 on the standard image: it moves to the legacy one
        self.assertNotEqual(code, 0)
        self.assertIn("The node's new image ghcr.io/winuxnomacs/splatme-node-legacy:latest did not start", said)
        self.assertIn("upgrade again", said)
        self.assertNotIn("connect", said)
        self.assertEqual(written["SPLATNODE_IMAGE"], "ghcr.io/winuxnomacs/splatme-node-legacy:latest")
        self.assertFalse(any(c.startswith("image rm ") for c in calls), calls)
        open(self.up_ok, "w").close()
        code, said, calls, written = self.upgrade()
        self.assertEqual(code, 0, said)
        self.assertIn("image rm id-splatme-node:latest", calls)
        self.assertNotIn("image rm id-splatme-node-legacy:latest", calls)
        self.assertNotIn("SPLATNODE_PREVIOUS_IMAGE", written)
        self.assertEqual((written["SPLATNODE_IMAGE"], written["SPLATNODE_TOKEN"]), ("ghcr.io/winuxnomacs/splatme-node-legacy:latest", "t"))

