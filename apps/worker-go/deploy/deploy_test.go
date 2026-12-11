package deploy

import (
	"bufio"
	"os"
	"reflect"
	"sort"
	"strings"
	"testing"

	"hourglass/worker/internal/config"
)

func unitDirectives(t *testing.T) map[string][]string {
	t.Helper()
	f, err := os.Open("hourglass-worker.service")
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	out := map[string][]string{}
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if k, v, ok := strings.Cut(line, "="); ok && !strings.HasPrefix(line, "#") {
			out[k] = append(out[k], v)
		}
	}
	return out
}

func TestUnitDirectives(t *testing.T) {
	d := unitDirectives(t)
	want := map[string]string{
		"User":            "hourglass",
		"Group":           "hourglass",
		"EnvironmentFile": "/etc/hourglass/worker.env",
		"ExecStart":       "/opt/hourglass/bin/worker",
		"Restart":         "on-failure",
		"RestartSec":      "5",
		"KillSignal":      "SIGTERM",
		"TimeoutStopSec":  "45",
		"NoNewPrivileges": "yes",
		"ProtectSystem":   "strict",
		"ProtectHome":     "yes",
		"PrivateTmp":      "yes",
		"ReadWritePaths":  "/var/lib/hourglass",
		"MemoryMax":       "4G",
		"WantedBy":        "multi-user.target",
	}
	for k, v := range want {
		if got := d[k]; len(got) != 1 || got[0] != v {
			t.Errorf("%s = %v, want %q", k, got, v)
		}
	}
	if u := d["User"]; len(u) == 1 && (u[0] == "root" || u[0] == "0") {
		t.Error("unit must not run as root")
	}
}

func TestEnvExampleMatchesConfig(t *testing.T) {
	raw, err := os.ReadFile("worker.env.example")
	if err != nil {
		t.Fatal(err)
	}
	var got []string
	for _, line := range strings.Split(string(raw), "\n") {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		k, v, ok := strings.Cut(line, "=")
		if !ok {
			t.Fatalf("bad line %q", line)
		}
		if strings.Contains(v, "sk-") || strings.Contains(v, "eyJ") {
			t.Errorf("%s looks like a real secret", k)
		}
		got = append(got, k)
	}
	var want []string
	rt := reflect.TypeOf(config.Config{})
	for i := 0; i < rt.NumField(); i++ {
		want = append(want, "WORKER_"+rt.Field(i).Tag.Get("envconfig"))
	}
	sort.Strings(got)
	sort.Strings(want)
	if !reflect.DeepEqual(got, want) {
		t.Errorf("env example vars %v != config vars %v", got, want)
	}
}
