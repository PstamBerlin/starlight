// The site's pictures of Starlight: its real menu on a made-up handheld, by day and by night.
// shots <theme> <games> <songs> <photo.png> <folder to work in, ending in /> <out folder, ending in />
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <functional>
#include <set>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/un.h>
#include <unistd.h>
#include "menu/ear.h"
#include "menu/shell.h"
#include "aurora/draw.h"
#define STB_IMAGE_IMPLEMENTATION
#include "../third_party/stb_image.h"
#define STB_IMAGE_WRITE_IMPLEMENTATION
#include "../third_party/stb_image_write.h"
using aurora::Key;
using menu::Shell;

static std::string root, out, sky;
static void put(const std::string& path, const std::string& text, bool run = false)
{
	const std::string at = root + path;
	for (size_t i = root.size(); (i = at.find('/', i + 1)) != std::string::npos;) mkdir(at.substr(0, i).c_str(), 0755);
	std::ofstream(at, std::ios::binary) << text;
	if (run) chmod(at.c_str(), 0755);
}
struct Box : menu::Speaker
{
	menu::Mixer m; std::vector<int16_t> b = std::vector<int16_t>(1920);
	void own(std::shared_ptr<menu::Source> s) override { m.own(s); }
	void hold(bool on) override { m.hold(on); }
	menu::Played played() override { return m.played(); }
	void hear(menu::Heard& h) override { m.hear(h); }
	void play() { m.render(b.data(), 960); }
};
static aurora::Canvas top(1024, 768), bottom(1024, 768);
static void draw(Shell& sh) { aurora::Status s; s.date = "Mon 28 Dec"; s.clock = sky.empty() ? "16:20" : "20:45"; s.battery = 84; s.wifi = 3; sh.draw(top, bottom, s); }
static void shot(Shell& sh, const std::string& name)
{
	draw(sh); draw(sh);
	for (auto* c : { &top, &bottom })
	{
		std::vector<unsigned char> d(c->px.size() * 3);
		for (size_t i = 0; i < c->px.size(); i++) { d[i*3] = c->px[i] >> 16; d[i*3+1] = c->px[i] >> 8; d[i*3+2] = c->px[i]; }
		stbi_write_png((out + name + sky + (c == &top ? "-top" : "-bottom") + ".png").c_str(), c->w, c->h, 3, d.data(), c->w * 3);
	}
}

int main(int argc, char** argv)
{
	if (argc < 7) return 2;
	const std::string assets = argv[1], games = argv[2], songs = argv[3], photo = argv[4], work = argv[5];
	out = argv[6]; root = work + "r";
	if (system(("rm -rf '" + root + "' && mkdir -p '" + root + "/data/music' '" + root + "/data/pictures' '" + root + "/data/banana/buddies' '" + root + "/usr/share/aurora/games' '" + root + "/run/banana/near' '" + root + "/sys/class/backlight/backlight1'").c_str())) return 2;
	if (system(("cp '" + games + "'/*.nds '" + root + "/usr/share/aurora/games/' && cp '" + photo + "' '" + root + "/data/pictures/My console.png'").c_str())) return 2;
	if (system(("i=1; for s in Home Weekend Plaza Moonrise Bubbles; do f=$(echo $s | tr A-Z a-z); ffmpeg -nostdin -v error -y -t 60 -i '" + songs + "/'$f.wav -i '" + photo + "' -map 0:a -map 1:v -c:a flac -c:v png -disposition:v attached_pic -metadata title=$s -metadata artist=Starlight '" + root + "/data/music/'$i.flac || exit 1; i=$((i+1)); done").c_str())) return 2;
	put("/etc/banana/systems.conf", "[nds]\nrun = /usr/libexec/banana/run-nds %ROM%\n");
	put("/usr/libexec/banana/run-nds", "#!/bin/sh\n", true);
	put("/usr/bin/aurora-near", "#!/bin/sh\n", true);
	put("/usr/bin/arecord", "#!/bin/sh\nffmpeg -nostdin -v quiet -i '" + root + "/data/music/2.flac' -ss 5 -t 6 -af volume=.25 -ar 48000 -ac 1 -f s16le pipe:1\nexec sleep 100\n", true);
	put("/etc/banana/version", "0.8.1\n"); put("/etc/banana/board", "rgds-plus\n");
	put("/sys/class/backlight/backlight1/max_brightness", "200\n"); put("/sys/class/backlight/backlight1/brightness", "100\n");
	put("/data/banana/settings.conf", "wifi = on\naurora_streak = on\n");
	const std::string g = root + "/usr/share/aurora/games/";
	put("/data/banana/aurora-played.txt", "9000\t" + g + "Moon & Bloop.nds\n6200\t" + g + "Little One.nds\n19000\t" + g + "Blocks 3D.nds\n900\t" + g + "Desk.nds\n");

	// friends made by the dice, all with a friendly mouth
	std::vector<buddies::Buddy> who;
	const char* names[] = { "Mika", "Ben", "Cleo", "Juno", "Oskar", "Lina" };
	const int seeds[] = { 43, 16, 71, 30, 27, 62 };
	const int hats[] = { 0, 0, 10, 0, 11, 9 };
	for (int i = 0; i < 6; i++)
	{
		buddies::Buddy b; buddies::Dice r((uint32_t)seeds[i] * 7919u + 13);
		b.girl = seeds[i] & 1; buddies::randomFace(b, r);
		b.mouth = i % 2 ? 23 : 14; b.mustache = b.beard = b.mole = b.makeup = b.wrinkles = 0;
		b.name = names[i]; b.id = 0x80000001u + (uint32_t)i; b.hat = hats[i]; b.hatColor = (i * 5 + 2) % buddies::SHIRTS; b.shirt = (i * 7 + 3) % buddies::SHIRTS; b.outfit = (i * 3 + 1) % buddies::OUTFITS;
		who.push_back(b);
	}
	{ auto db = buddies::emptyDb(); buddies::writeDb(db, who); put("/data/banana/buddies/CFL_DB.dat", std::string((const char*)db.data(), db.size())); }
	auto wire = [](const buddies::Buddy& b) { uint8_t raw[buddies::RECORD]; buddies::pack(b, 0, raw); std::string s((const char*)raw, sizeof raw); s += (char)b.hat; s += (char)b.hatColor; s += (char)b.outfit; return near::hex(s); };
	const std::string ben = "0011223344556677", cleo = "8899aabbccddeeff", folder = "/data/banana/aurora-friends/" + ben;
	auto note = [](const std::string& text, bool mine, int n) { near::Note x; x.when = 1798470000 + n * 60; x.id = "00000000000000a" + std::to_string(n); x.text = text; x.mine = mine; x.there = true; return x; };
	std::string lines = near::line(note("I just got to level 9!", false, 1)) + near::line(note("Wow! Which game?", true, 2));
	near::Drawing d;
	for (int y = 0; y < near::HIGH; y++) for (int x = 0; x < near::WIDE; x++)
	{
		const double r = std::hypot(x - 160, y - 90);
		auto& p = d.px[(size_t)y * near::WIDE + (size_t)x];
		if (std::abs(r - 58) < 4 || std::hypot(x - 140, y - 74) < 6 || std::hypot(x - 180, y - 74) < 6 || (std::abs(r - 34) < 3 && y > 98)) p = 8;
		for (const auto& s : { std::pair<int,int>{ 50, 40 }, { 272, 52 }, { 60, 140 }, { 262, 136 } }) { const double a = std::abs(x - s.first), b = std::abs(y - s.second); if (std::sqrt(a) + std::sqrt(b) < 4.2) p = 4; }
	}
	near::Note pic = note("", false, 3); pic.drawn = true; lines += near::line(pic) + near::line(note("Moon & Bloop! Look, that's me", false, 4)) + near::line(note("Haha, so good", true, 5));
	put(folder + "/notes", lines);
	{ std::ofstream f(root + folder + "/00000000000000a3.draw", std::ios::binary); f << near::pack(d); }
	put("/run/banana/near/state", "on\t1\nsaid\t0\t\nfriend\t" + ben + "\tBen\t" + wire(who[1]) + "\t1\t0\ta.0\nfriend\t" + cleo + "\tCleo\t" + wire(who[2]) + "\t1\t0\tb.0\n");
	sockaddr_un a = {}; a.sun_family = AF_UNIX; const std::string door = root + "/run/banana/near/do";
	if (door.size() >= sizeof a.sun_path) { printf("the folder's name is too long\n"); return 2; }
	snprintf(a.sun_path, sizeof a.sun_path, "%s", door.c_str());
	const int fd = socket(AF_UNIX, SOCK_DGRAM, 0); if (bind(fd, (sockaddr*)&a, sizeof a)) return 2;

	menu::System sys(root);
	std::map<std::string, std::string> rare; for (const auto& b : who) rare[buddies::rareKey(b)] = "-";
	sys.setRares(rare);
	Box box;	// (outlives the menu, which stops its music on the way out)
	Shell sh(sys, assets, { root + "/usr/share/aurora/games" });
	sh.media().speaker(&box);
	double now = 1;
	auto run = [&](double s) { for (const double e = now + s; now < e; now += .02) { box.play(); if (sh.tick(now)) draw(sh); usleep(1200); } };
	auto to = [&](const std::string& key) { return const_cast<aurora::Home&>(sh.home()).choose(key); };
	auto home = [&] { for (int i = 0; i < 6 && sh.page() != Shell::Home; i++) sh.key(Key::B); };
	auto tap = [&](float x, float y) { sh.touchDown(x, y, now += .1); sh.touchUp(x, y, now += .05); };
	for (const auto& i : sh.home().items()) if (!i.key.empty()) printf("tile %s\n", i.key.c_str());
	to("@badges"); sh.key(Key::A); run(.5); home(); run(.5);	// (what was reached is seen, and not said over the home screen)
	for (const char* look : { "", "-night" })
	{
		sky = look; aurora::useLook(look);
		home();
		to(g + "Moon & Bloop.nds"); run(.6); shot(sh, "home");
		to("@buddies"); sh.key(Key::A); run(.6); shot(sh, "starfolks"); home();
		if (to("@friends")) { sh.key(Key::A); run(.6); sh.key(Key::A); run(.6); shot(sh, "friends"); home(); }
		if (to("@media"))
		{
			sh.key(Key::A); run(.4);
			sh.key(Key::A); run(2.2);
			if (!sh.media().dancing()) sh.key(Key::X);
			run(2.6); shot(sh, "dance");
			sh.key(Key::X); run(.4); shot(sh, "music");
			sh.media().rest();
			home();
		}
		if (to("@badges")) { sh.key(Key::A); run(.6); shot(sh, "badges"); home(); }
	}
	// the widgets, put on once for both
	home();
	for (float x = 200; x < 560 && !sh.home().picking(); x += 20) { tap(x, 28); if (sh.page() != Shell::Home) sh.key(Key::B); }
	const std::set<std::string> want = { "w:clock", "w:buddy", "w:music", "w:photo", "w:day", "w:played" };
	const auto all = sh.home().widgets();
	for (size_t i = 0; i < all.size(); i++) { const std::string k = sh.home().shown()->key; if (want.count(k) != (size_t)sh.home().has(k)) sh.key(Key::A); sh.key(Key::Down); }
	sh.key(Key::B); run(1);
	for (const char* look : { "", "-night" }) { sky = look; aurora::useLook(look); to("w:buddy"); run(.8); shot(sh, "widgets"); }
	close(fd);
	return 0;
}
