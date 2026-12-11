using System;
using System.Runtime.InteropServices.JavaScript;
using System.Text.Json;
using Content.Shared.Atmos;

// Developer probe, not a game client. Calls the original Content.Shared assembly
// without copying its atmosphere formulas into the browser implementation.
public static partial class Program
{
    public static void Main() { }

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
