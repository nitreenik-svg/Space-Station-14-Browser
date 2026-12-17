using System;
using System.Runtime.InteropServices.JavaScript;
using System.Text.Json;
using Content.Shared.Atmos;
using Content.Client.Stylesheets.Palette;

// Managed bridge for the browser. The native window loop must not run on the DOM thread.
public static partial class Program
{
    public static void Main() { }

    [JSExport]
    public static string ClientAssemblies()
    {
        var entry = typeof(Content.Client.Entry.EntryPoint);
        return JsonSerializer.Serialize(new {
            content = entry.Assembly.GetName().Name,
            engine = typeof(Robust.Client.UserInterface.Control).Assembly.GetName().Name,
            palette = typeof(ColorPalette).Assembly.GetName().Name
        });
    }

    [JSExport]
    public static string ReadPalette(string hex, double lightness, double chroma)
    {
        var p = ColorPalette.FromHexBase(hex, (float)lightness, (float)chroma);
        static float[] Channels(Color c) => [c.R, c.G, c.B];
        return JsonSerializer.Serialize(new {
            @base = Channels(p.Base), element = Channels(p.Element),
            hover = Channels(p.HoveredElement), pressed = Channels(p.PressedElement),
            disabled = Channels(p.DisabledElement), background = Channels(p.Background),
            backgroundLight = Channels(p.BackgroundLight), backgroundDark = Channels(p.BackgroundDark),
            text = Channels(p.Text), textDark = Channels(p.TextDark)
        });
    }

    [JSExport]
    public static string CheckOriginalAtmosphere()
    {
        var mixture = new GasMixture(Atmospherics.CellVolume) { Temperature = Atmospherics.T20C };
        mixture.SetMoles(Gas.Oxygen, Atmospherics.MolesCellStandard * 0.21f);
        mixture.SetMoles(Gas.Nitrogen, Atmospherics.MolesCellStandard * 0.79f);
        var pressure = mixture.Pressure;
        var removed = mixture.RemoveRatio(0.25f);
        var conserved = MathF.Abs(mixture.TotalMoles + removed.TotalMoles - Atmospherics.MolesCellStandard) < 0.001f;
        var quarter = MathF.Abs(removed.Pressure / pressure - 0.25f) < 0.0001f;
        mixture.MarkImmutable();
        var oxygen = mixture.GetMoles(Gas.Oxygen);
        mixture.SetMoles(Gas.Oxygen, 0);
        var immutable = mixture.GetMoles(Gas.Oxygen) == oxygen;
        var standardPressure = MathF.Abs(pressure - Atmospherics.OneAtmosphere) < 0.01f;
        if (!conserved || !quarter || !immutable || !standardPressure)
            throw new InvalidOperationException("Original atmosphere browser checks failed.");
        return JsonSerializer.Serialize(new {
            assembly = typeof(GasMixture).Assembly.GetName().Name,
            pressure, conserved, quarter, immutable, standardPressure
        });
    }
}
